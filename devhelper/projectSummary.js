// projectSummaryHelper.js - Complete Project Analysis Engine
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Main entry point for the project analysis engine
 * @param {string} projectRoot - The root directory of the project to analyze
 * @param {Object} options - Configuration options
 * @param {string} options.format - Output format ('markdown', 'json', or 'html')
 * @param {string} options.outputDir - Directory to save reports (defaults to projectRoot/docs)
 * @param {boolean} options.verbose - Whether to log detailed information during analysis
 * @returns {Promise<Object>} - The full project analysis results
 */
export async function writeProjectSummary(projectRoot, options = {}) {
  const startTime = Date.now();
  
  // Default options
  const config = {
    format: options.format || 'markdown',
    outputDir: options.outputDir || path.join(projectRoot, 'docs'),
    verbose: options.verbose || false,
    ignorePatterns: options.ignorePatterns || ['node_modules', '.git', '.vscode', '.idea', 'dist', 'build'],
    includeLineCount: options.includeLineCount !== false,
    includeDependencies: options.includeDependencies !== false,
    includeFileStats: options.includeFileStats !== false,
  };

  if (config.verbose) {
    console.log(`Starting project analysis for ${projectRoot}`);
    console.log(`Output format: ${config.format}`);
  }

  // Initialize analyzer
  const analyzer = new ProjectAnalyzer(projectRoot, config);
  
  // Run the analysis
  const analysisResult = await analyzer.analyze();
  
  // Generate the report
  await analyzer.generateReport(analysisResult, config.format);
  
  const endTime = Date.now();
  
  if (config.verbose) {
    console.log(`Analysis completed in ${(endTime - startTime) / 1000} seconds`);
    console.log(`Report saved to ${config.outputDir}`);
  }
  
  return analysisResult;
}

/**
 * Core analysis engine class
 */
class ProjectAnalyzer {
  constructor(projectRoot, config) {
    this.projectRoot = projectRoot;
    this.config = config;
    this.fileTypes = {
      routes: [],
      controllers: [],
      middleware: [],
      models: [],
      utils: [],
      views: [],
      public: {
        js: [],
        css: [],
        other: []
      },
      config: [],
      tests: [],
      other: []
    };
    this.fileStats = {};
    this.dependencies = {};
    this.projectStructure = {};
  }

  /**
   * Main analysis method
   */
  async analyze() {
    // Create output directory if it doesn't exist
    await fs.mkdir(this.config.outputDir, { recursive: true });

    // Find all project files
    const allFiles = await this.findAllFiles(this.projectRoot);

    // Analyze package.json for dependencies
    if (this.config.includeDependencies) {
      await this.analyzeDependencies(this.projectRoot);
    }

    // Process and categorize each file
    await Promise.all(allFiles.map(async (filePath) => {
      await this.processFile(filePath);
    }));

    // Organize into a structured result
    return this.organizeResults();
  }

  /**
   * Find all files in the project recursively
   */
  async findAllFiles(dir, relativePath = '') {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    
    let files = [];
    
    for (const entry of entries) {
      const entryPath = path.join(dir, entry.name);
      const entryRelativePath = path.join(relativePath, entry.name);
      
      // Skip directories we want to ignore
      if (entry.isDirectory()) {
        if (!this.config.ignorePatterns.some(pattern => 
          entryPath.includes(pattern) || entry.name.startsWith('.'))) {
          const subFiles = await this.findAllFiles(entryPath, entryRelativePath);
          files = files.concat(subFiles);
        }
      } else {
        files.push(entryPath);
      }
    }
    
    return files;
  }

  /**
   * Process a single file based on its type
   */
  async processFile(filePath) {
    const relativePath = path.relative(this.projectRoot, filePath);
    const fileExt = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath);
    
    // Get file stats
    if (this.config.includeFileStats) {
      try {
        const stats = await fs.stat(filePath);
        this.fileStats[relativePath] = {
          size: stats.size,
          lastModified: stats.mtime,
          created: stats.birthtime,
        };
        
        if (this.config.includeLineCount) {
          this.fileStats[relativePath].lineCount = await this.countFileLines(filePath);
        }
      } catch (err) {
        console.error(`Error getting stats for ${filePath}:`, err);
      }
    }
    
    // Categorize the file
    if (this.isRouteFile(filePath, fileName)) {
      this.fileTypes.routes.push(relativePath);
      await this.analyzeRouteFile(filePath, relativePath);
    } 
    else if (this.isControllerFile(filePath, fileName)) {
      this.fileTypes.controllers.push(relativePath);
      await this.analyzeControllerFile(filePath, relativePath);
    } 
    else if (this.isMiddlewareFile(filePath, fileName)) {
      this.fileTypes.middleware.push(relativePath);
      await this.analyzeMiddlewareFile(filePath, relativePath);
    } 
    else if (this.isModelFile(filePath, fileName)) {
      this.fileTypes.models.push(relativePath);
      await this.analyzeModelFile(filePath, relativePath);
    } 
    else if (this.isViewFile(filePath, fileExt)) {
      this.fileTypes.views.push(relativePath);
      await this.analyzeViewFile(filePath, relativePath);
    } 
    else if (this.isPublicFile(filePath)) {
      if (fileExt === '.js' || fileExt === '.mjs') {
        this.fileTypes.public.js.push(relativePath);
        await this.analyzeJsFile(filePath, relativePath);
      } 
      else if (fileExt === '.css') {
        this.fileTypes.public.css.push(relativePath);
        await this.analyzeCssFile(filePath, relativePath);
      } 
      else {
        this.fileTypes.public.other.push(relativePath);
      }
    } 
    else if (this.isUtilFile(filePath, fileName)) {
      this.fileTypes.utils.push(relativePath);
      await this.analyzeUtilFile(filePath, relativePath);
    } 
    else if (this.isConfigFile(filePath, fileName)) {
      this.fileTypes.config.push(relativePath);
      await this.analyzeConfigFile(filePath, relativePath);
    } 
    else if (this.isTestFile(filePath, fileName)) {
      this.fileTypes.tests.push(relativePath);
    } 
    else {
      this.fileTypes.other.push(relativePath);
    }
  }

  /**
   * Count lines in a file
   */
  async countFileLines(filePath) {
    return new Promise((resolve) => {
      let lineCount = 0;
      const readStream = createReadStream(filePath);
      const rl = createInterface({
        input: readStream,
        crlfDelay: Infinity
      });

      rl.on('line', () => {
        lineCount++;
      });

      rl.on('close', () => {
        resolve(lineCount);
      });

      // Handle errors
      readStream.on('error', () => {
        resolve(0); // Return 0 for files that can't be read
      });
    });
  }

  /**
   * Checks if a file is a route file based on name/path patterns
   */
  isRouteFile(filePath, fileName) {
    const routePatterns = [
      /routes?/i,
      /api[\\\/]/i,
      /router/i
    ];
    
    return fileName.includes('route') || 
           fileName.includes('router') || 
           routePatterns.some(pattern => pattern.test(filePath));
  }

  /**
   * Checks if a file is a controller
   */
  isControllerFile(filePath, fileName) {
    return fileName.includes('controller') || 
           filePath.includes('controllers') || 
           filePath.includes('handlers');
  }

  /**
   * Checks if a file is middleware
   */
  isMiddlewareFile(filePath, fileName) {
    return fileName.includes('middleware') || 
           filePath.includes('middleware');
  }

  /**
   * Checks if a file is a model
   */
  isModelFile(filePath, fileName) {
    const modelPatterns = [
      /models?[\\\/]/i,
      /schema/i,
      /entity/i,
      /mongoose/i
    ];
    
    return fileName.includes('model') || 
           fileName.includes('schema') || 
           modelPatterns.some(pattern => pattern.test(filePath));
  }

  /**
   * Checks if a file is a view
   */
  isViewFile(filePath, fileExt) {
    const viewExts = ['.ejs', '.pug', '.hbs', '.handlebars', '.jsx', '.tsx', '.vue', '.svelte'];
    return viewExts.includes(fileExt) || 
           filePath.includes('views') || 
           filePath.includes('templates');
  }

  /**
   * Checks if a file is in the public directory
   */
  isPublicFile(filePath) {
    return filePath.includes('public') || 
           filePath.includes('static') || 
           filePath.includes('assets');
  }

  /**
   * Checks if a file is a utility
   */
  isUtilFile(filePath, fileName) {
    return fileName.includes('util') || 
           filePath.includes('utils') || 
           filePath.includes('helpers');
  }

  /**
   * Checks if a file is configuration
   */
  isConfigFile(filePath, fileName) {
    return fileName.includes('config') || 
           filePath.includes('config') ||
           fileName === 'package.json' ||
           fileName.endsWith('.config.js') ||
           fileName.endsWith('.env');
  }

  /**
   * Checks if a file is a test file
   */
  isTestFile(filePath, fileName) {
    return fileName.includes('.test.') || 
           fileName.includes('.spec.') || 
           filePath.includes('__tests__') ||
           filePath.includes('test/') ||
           filePath.includes('tests/');
  }

  /**
   * Analyze package.json for dependencies
   */
  async analyzeDependencies(projectRoot) {
    try {
      const packageJsonPath = path.join(projectRoot, 'package.json');
      const packageJsonContent = await fs.readFile(packageJsonPath, 'utf8');
      const packageJson = JSON.parse(packageJsonContent);
      
      this.dependencies = {
        name: packageJson.name,
        version: packageJson.version,
        description: packageJson.description,
        main: packageJson.main,
        dependencies: packageJson.dependencies || {},
        devDependencies: packageJson.devDependencies || {},
      };
      
      // Find dynamic imports in project files
      // This will happen in the file analysis sections
      
    } catch (err) {
      if (this.config.verbose) {
        console.warn('No package.json found or error parsing it:', err.message);
      }
      this.dependencies = {
        error: 'Could not analyze package.json',
        details: err.message
      };
    }
  }

  /**
   * Analyze a route file to extract routes, methods, and controllers
   */
  async analyzeRouteFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.routes) {
        this.projectStructure.routes = {};
      }
      
      const routeInfo = {
        path: relativePath,
        endpoints: []
      };
      
      // Extract all route definitions (Express style)
      const routePatterns = [
        /(?:router|app)\.(?:get|post|put|delete|patch|all|options|head|use)\s*\(\s*['"`]([^'"`]+)['"`][^)]*(?:controller\.(\w+)|['"`](\w+)['"`]|(\w+))/g,
        /(?:router|app)\.route\s*\(\s*['"`]([^'"`]+)['"`]\s*\)[^;]*/g
      ];
      
      for (const pattern of routePatterns) {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          if (match[0].includes('.route(')) {
            // Handle route().get().post() chains
            const routePath = match[1];
            const routeBlock = match[0];
            
            const methodPattern = /\.(get|post|put|delete|patch|all|options|head)\s*\(\s*(?:['"`]([^'"`]+)['"`]|[^,)]+)/g;
            let methodMatch;
            
            while ((methodMatch = methodPattern.exec(routeBlock)) !== null) {
              const method = methodMatch[1].toUpperCase();
              const handler = methodMatch[2] || 'middleware function';
              
              routeInfo.endpoints.push({
                method,
                path: routePath,
                handler
              });
            }
          } else {
            // Handle normal routes
            const method = match[0].match(/\.(get|post|put|delete|patch|all|options|head|use)/)[1].toUpperCase();
            const path = match[1];
            const handler = match[2] || match[3] || match[4] || 'middleware function';
            
            routeInfo.endpoints.push({
              method,
              path,
              handler
            });
          }
        }
      }
      
      // Look for router imports and connections to controllers
      const controllerImports = [];
      const importPattern = /(?:import|require)\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g;
      let importMatch;
      
      while ((importMatch = importPattern.exec(content)) !== null) {
        if (importMatch[1].includes('controller') || importMatch[1].includes('handlers')) {
          controllerImports.push(importMatch[1]);
        }
      }
      
      routeInfo.connectedControllers = controllerImports;
      
      this.projectStructure.routes[relativePath] = routeInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing route file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a controller file to extract functions and model usage
   */
  async analyzeControllerFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.controllers) {
        this.projectStructure.controllers = {};
      }
      
      const controllerInfo = {
        path: relativePath,
        functions: [],
        usedModels: []
      };
      
      // Extract exported functions
      const exportedFunctions = [];
      
      // CommonJS exports
      const exportPattern = /exports\.(\w+)\s*=\s*(?:async\s*)?function/g;
      let exportMatch;
      
      while ((exportMatch = exportPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // ES6 exports
      const es6ExportPattern = /export\s+(?:async\s+)?function\s+(\w+)/g;
      while ((exportMatch = es6ExportPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // Arrow function exports
      const arrowPattern = /export\s+const\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[^=]+)=>/g;
      while ((exportMatch = arrowPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // Find model imports and usages
      const modelImportPattern = /(?:import|require)\s*\(?['"`]\.\.?\/models\/([^'"`\/]+)/g;
      let modelMatch;
      const usedModels = new Set();
      
      while ((modelMatch = modelImportPattern.exec(content)) !== null) {
        usedModels.add(modelMatch[1]);
      }
      
      // Look for mongoose model references
      const mongooseModelPattern = /(?:import|require)\s*\(?['"`]([^'"`]+)['"`]\)?.*?(\w+)\.model\(/g;
      while ((modelMatch = mongooseModelPattern.exec(content)) !== null) {
        usedModels.add(modelMatch[1]);
      }
      
      // Additional model usage through direct references
      const directModelUsagePattern = /\b(User|Product|Order|Category|Post|Comment|Article)\b/g;
      while ((modelMatch = directModelUsagePattern.exec(content)) !== null) {
        if (!modelMatch[0].endsWith('Controller')) {
          usedModels.add(modelMatch[1]);
        }
      }
      
      // Function details
      for (const funcName of exportedFunctions) {
        // Extract function documentation if available
        const funcDocPattern = new RegExp(`\\/\\*\\*[\\s\\S]*?\\*\\/\\s*(?:exports\\.${funcName}|function\\s+${funcName}|const\\s+${funcName}\\s*=)`, 'g');
        const funcDoc = funcDocPattern.exec(content);
        
        let documentation = '';
        if (funcDoc) {
          documentation = funcDoc[0].split('*/')[0].replace(/\/\*\*|\*/g, '').trim();
        }
        
        controllerInfo.functions.push({
          name: funcName,
          documentation
        });
      }
      
      controllerInfo.usedModels = Array.from(usedModels);
      
      this.projectStructure.controllers[relativePath] = controllerInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing controller file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a middleware file
   */
  async analyzeMiddlewareFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.middleware) {
        this.projectStructure.middleware = {};
      }
      
      const middlewareInfo = {
        path: relativePath,
        functions: [],
        purpose: 'Unknown'
      };
      
      // Extract exported middleware functions (similar to controller analysis)
      const exportedFunctions = [];
      
      // CommonJS exports
      const exportPattern = /exports\.(\w+)\s*=\s*(?:async\s*)?function/g;
      let exportMatch;
      
      while ((exportMatch = exportPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // ES6 exports
      const es6ExportPattern = /export\s+(?:async\s+)?function\s+(\w+)/g;
      while ((exportMatch = es6ExportPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // Arrow function exports
      const arrowPattern = /export\s+const\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[^=]+)=>/g;
      while ((exportMatch = arrowPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // Try to determine the middleware purpose
      if (content.includes('jwt') || content.includes('token') || content.includes('auth')) {
        middlewareInfo.purpose = 'Authentication/Authorization';
      } else if (content.includes('validate') || content.includes('schema')) {
        middlewareInfo.purpose = 'Validation';
      } else if (content.includes('cors')) {
        middlewareInfo.purpose = 'CORS handling';
      } else if (content.includes('log')) {
        middlewareInfo.purpose = 'Logging';
      } else if (content.includes('error') || content.includes('catch')) {
        middlewareInfo.purpose = 'Error handling';
      } else if (content.includes('upload') || content.includes('multer')) {
        middlewareInfo.purpose = 'File upload';
      } else if (content.includes('cache') || content.includes('redis')) {
        middlewareInfo.purpose = 'Caching';
      } else if (content.includes('rate') || content.includes('limit')) {
        middlewareInfo.purpose = 'Rate limiting';
      }
      
      // Function details with documentation
      for (const funcName of exportedFunctions) {
        const funcDocPattern = new RegExp(`\\/\\*\\*[\\s\\S]*?\\*\\/\\s*(?:exports\\.${funcName}|function\\s+${funcName}|const\\s+${funcName}\\s*=)`, 'g');
        const funcDoc = funcDocPattern.exec(content);
        
        let documentation = '';
        if (funcDoc) {
          documentation = funcDoc[0].split('*/')[0].replace(/\/\*\*|\*/g, '').trim();
        }
        
        // Try to extract parameters by looking at req.body, req.params usage
        const paramPattern = new RegExp(`\\b${funcName}\\b[^{]*{[\\s\\S]*?req\\.(?:body|params|query)\\.([\\w.]+)`, 'g');
        const params = new Set();
        let paramMatch;
        
        while ((paramMatch = paramPattern.exec(content)) !== null) {
          params.add(paramMatch[1]);
        }
        
        middlewareInfo.functions.push({
          name: funcName,
          documentation,
          validatesFields: Array.from(params)
        });
      }
      
      this.projectStructure.middleware[relativePath] = middlewareInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing middleware file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a model file to extract schema fields and rules
   */
  async analyzeModelFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.models) {
        this.projectStructure.models = {};
      }
      
      const modelInfo = {
        path: relativePath,
        name: path.basename(filePath, path.extname(filePath)),
        fields: {},
        hooks: [],
        methods: []
      };
      
      // Extract model name more accurately if possible
      const modelNamePattern = /(?:mongoose\.model|model)\s*\(\s*['"`](\w+)['"`]/;
      const modelNameMatch = modelNamePattern.exec(content);
      
      if (modelNameMatch) {
        modelInfo.name = modelNameMatch[1];
      }
      
      // Extract schema definition
      let schemaContent = '';
      const schemaPattern = /new\s+(?:mongoose\.)?Schema\s*\(\s*({[\s\S]*?})\s*(?:,\s*({[\s\S]*?}))?\s*\)/;
      const schemaMatch = schemaPattern.exec(content);
      
      if (schemaMatch) {
        schemaContent = schemaMatch[1];
        
        // Extract field definitions
        // This is a simplified approach - a complete parser would be more accurate
        const fieldPattern = /(['"`]?\w+['"`]?)\s*:\s*(?:{[\s\S]*?type\s*:\s*(?:mongoose\.Schema\.Types\.)?([\w.]+)[\s\S]*?}|([\w.]+))/g;
        let fieldMatch;
        
        while ((fieldMatch = fieldPattern.exec(schemaContent)) !== null) {
          const fieldName = fieldMatch[1].replace(/['"]/g, '');
          const fieldType = fieldMatch[2] || fieldMatch[3];
          
          // Extract validation rules if any
          const validationRules = {};
          
          if (fieldMatch[0].includes('required')) {
            validationRules.required = true;
          }
          
          if (fieldMatch[0].includes('unique')) {
            validationRules.unique = true;
          }
          
          if (fieldMatch[0].includes('enum')) {
            const enumPattern = /enum\s*:\s*\[([^\]]+)\]/;
            const enumMatch = enumPattern.exec(fieldMatch[0]);
            if (enumMatch) {
              validationRules.enum = enumMatch[1].split(',').map(item => item.trim().replace(/['"]/g, ''));
            }
          }
          
          if (fieldMatch[0].includes('min')) {
            const minPattern = /min\s*:\s*(\d+)/;
            const minMatch = minPattern.exec(fieldMatch[0]);
            if (minMatch) {
              validationRules.min = parseInt(minMatch[1]);
            }
          }
          
          if (fieldMatch[0].includes('max')) {
            const maxPattern = /max\s*:\s*(\d+)/;
            const maxMatch = maxPattern.exec(fieldMatch[0]);
            if (maxMatch) {
              validationRules.max = parseInt(maxMatch[1]);
            }
          }
          
          if (fieldMatch[0].includes('default')) {
            const defaultPattern = /default\s*:\s*(['"]?[\w.]+['"]?)/;
            const defaultMatch = defaultPattern.exec(fieldMatch[0]);
            if (defaultMatch) {
              validationRules.default = defaultMatch[1].replace(/['"]/g, '');
            }
          }
          
          modelInfo.fields[fieldName] = {
            type: fieldType,
            validation: validationRules
          };
        }
      }
      
      // Extract hooks (pre/post)
      const hookPattern = /\b(pre|post)\s*\(\s*['"`](\w+)['"`]/g;
      let hookMatch;
      
      while ((hookMatch = hookPattern.exec(content)) !== null) {
        modelInfo.hooks.push({
          type: hookMatch[1],
          action: hookMatch[2]
        });
      }
      
      // Extract methods
      const methodPattern = /\b(?:schema|modelSchema)\.(?:methods|statics)\.(\w+)\s*=\s*(?:async\s*)?function/g;
      let methodMatch;
      
      while ((methodMatch = methodPattern.exec(content)) !== null) {
        modelInfo.methods.push(methodMatch[1]);
      }
      
      this.projectStructure.models[relativePath] = modelInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing model file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a view file
   */
  async analyzeViewFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.views) {
        this.projectStructure.views = {};
      }
      
      const viewInfo = {
        path: relativePath,
        linkedScripts: [],
        linkedStyles: [],
        components: []
      };
      
      // Extract script links
      const scriptPattern = /<script[^>]*src=["']([^"']*)["'][^>]*>/g;
      let scriptMatch;
      
      while ((scriptMatch = scriptPattern.exec(content)) !== null) {
        viewInfo.linkedScripts.push(scriptMatch[1]);
      }
      
      // Extract style links
      const stylePattern = /<link[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']*)["'][^>]*>/g;
      let styleMatch;
      
      while ((styleMatch = stylePattern.exec(content)) !== null) {
        viewInfo.linkedStyles.push(styleMatch[1]);
      }
      
      // For React/JSX components, try to identify imported components
      if (filePath.endsWith('.jsx') || filePath.endsWith('.tsx') || filePath.endsWith('.vue')) {
        const importPattern = /import\s+(\{[^}]+\}|\w+)\s+from\s+['"]([^'"]+)['"]/g;
        let importMatch;
        
        while ((importMatch = importPattern.exec(content)) !== null) {
          const componentName = importMatch[1];
          const source = importMatch[2];
          
          if (!source.startsWith('.')) {
            continue; // Skip external libraries
          }
          
          // Process named imports
          if (componentName.startsWith('{')) {
            const components = componentName.slice(1, -1).split(',').map(c => c.trim());
            viewInfo.components.push(...components.map(c => ({
              name: c,
              source
            })));
          } else {
            viewInfo.components.push({
              name: componentName,
              source
            });
          }
        }
      }
      
      this.projectStructure.views[relativePath] = viewInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing view file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a JavaScript file
   */
  async analyzeJsFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.public) {
        this.projectStructure.public = { js: {}, css: {} };
      }
      
      const jsInfo = {
        path: relativePath,
        functions: [],
        eventListeners: [],
        selectors: [],
        imports: []
      };
      
      // Extract function definitions
      const functionPattern = /function\s+(\w+)\s*\([^)]*\)/g;
      let functionMatch;
      
      while ((functionMatch = functionPattern.exec(content)) !== null) {
        jsInfo.functions.push(functionMatch[1]);
      }
      
      // Extract arrow functions assigned to variables
      const arrowFunctionPattern = /const\s+(\w+)\s*=\s*(?:\([^)]*\)|[^=]+)=>/g;
      let arrowMatch;
      
      while ((arrowMatch = arrowFunctionPattern.exec(content)) !== null) {
        jsInfo.functions.push(arrowMatch[1]);
      }
      
      // Extract event listeners
      const eventListenerPattern = /addEventListener\s*\(\s*(['"`](\w+)['"`])[^)]*\)/g;
      let eventMatch;
      
      while ((eventMatch = eventListenerPattern.exec(content)) !== null) {
        jsInfo.eventListeners.push(eventMatch[2]);
      }
      
      // Extract jQuery or DOM selectors
      const selectorPattern = /\$\(\s*(['"`][^'"`]+['"`])\s*\)|\bdocument\.(?:querySelector|getElementById)\s*\(\s*(['"`][^'"`]+['"`])\s*\)/g;
      let selectorMatch;
      
      while ((selectorMatch = selectorPattern.exec(content)) !== null) {
        const selector = selectorMatch[1] || selectorMatch[2];
        if (selector) {
          jsInfo.selectors.push(selector.replace(/['"]/g, ''));
        }
      }
      
      // Extract ES6 imports for dynamic dependencies
      const importPattern = /import\s+(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)\s+from\s+['"]([^'"]+)['"]/g;
      let importMatch;
      
      while ((importMatch = importPattern.exec(content)) !== null) {
        jsInfo.imports.push(importMatch[1]);
        
        // Add to dynamic dependencies if not a relative import
        if (importMatch[1].charAt(0) !== '.' && !this.dependencies.dynamicImports) {
          this.dependencies.dynamicImports = [];
        }
        
        if (importMatch[1].charAt(0) !== '.') {
          this.dependencies.dynamicImports.push(importMatch[1]);
        }
      }
      
      this.projectStructure.public.js[relativePath] = jsInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing JS file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a CSS file
   */
  async analyzeCssFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.public && !this.projectStructure.public.css) {
        this.projectStructure.public = { js: {}, css: {} };
      }
      
      const cssInfo = {
        path: relativePath,
        selectors: [],
        mediaQueries: [],
        imports: []
      };
      
      // Extract class and ID selectors
      const selectorPattern = /([.#][\w-]+)[^\{]*\{/g;
      let selectorMatch;
      
      while ((selectorMatch = selectorPattern.exec(content)) !== null) {
        cssInfo.selectors.push(selectorMatch[1]);
      }
      
      // Extract media queries
      const mediaQueryPattern = /@media[^{]+\{/g;
      let mediaMatch;
      
      while ((mediaMatch = mediaQueryPattern.exec(content)) !== null) {
        cssInfo.mediaQueries.push(mediaMatch[0].replace(/\{$/, '').trim());
      }
      
      // Extract CSS imports
      const importPattern = /@import\s+(['"][^'"]+['"])/g;
      let importMatch;
      
      while ((importMatch = importPattern.exec(content)) !== null) {
        cssInfo.imports.push(importMatch[1].replace(/['"]/g, ''));
      }
      
      this.projectStructure.public.css[relativePath] = cssInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing CSS file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a utility file
   */
  async analyzeUtilFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.utils) {
        this.projectStructure.utils = {};
      }
      
      const utilInfo = {
        path: relativePath,
        functions: [],
        purpose: 'Unknown'
      };
      
      // Extract exported functions (similar to controller analysis)
      const exportedFunctions = [];
      
      // CommonJS exports
      const exportPattern = /exports\.(\w+)\s*=\s*(?:async\s*)?function/g;
      let exportMatch;
      
      while ((exportMatch = exportPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // ES6 exports
      const es6ExportPattern = /export\s+(?:async\s+)?function\s+(\w+)/g;
      while ((exportMatch = es6ExportPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // Arrow function exports
      const arrowPattern = /export\s+const\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[^=]+)=>/g;
      while ((exportMatch = arrowPattern.exec(content)) !== null) {
        exportedFunctions.push(exportMatch[1]);
      }
      
      // Try to determine utility purpose
      if (content.includes('format') || content.includes('parse')) {
        utilInfo.purpose = 'Formatting/Parsing';
      } else if (content.includes('valid')) {
        utilInfo.purpose = 'Validation';
      } else if (content.includes('http') || content.includes('fetch') || content.includes('axios')) {
        utilInfo.purpose = 'API/HTTP utilities';
      } else if (content.includes('auth') || content.includes('token') || content.includes('jwt')) {
        utilInfo.purpose = 'Authentication utilities';
      } else if (content.includes('date') || content.includes('time')) {
        utilInfo.purpose = 'Date/Time utilities';
      } else if (content.includes('format') || content.includes('string')) {
        utilInfo.purpose = 'String formatting';
      } else if (content.includes('calc') || content.includes('math')) {
        utilInfo.purpose = 'Calculation utilities';
      }
      
      // Function details with documentation
      for (const funcName of exportedFunctions) {
        const funcDocPattern = new RegExp(`\\/\\*\\*[\\s\\S]*?\\*\\/\\s*(?:exports\\.${funcName}|function\\s+${funcName}|const\\s+${funcName}\\s*=)`, 'g');
        const funcDoc = funcDocPattern.exec(content);
        
        let documentation = '';
        if (funcDoc) {
          documentation = funcDoc[0].split('*/')[0].replace(/\/\*\*|\*/g, '').trim();
        }
        
        utilInfo.functions.push({
          name: funcName,
          documentation
        });
      }
      
      this.projectStructure.utils[relativePath] = utilInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing utility file ${filePath}:`, err);
      }
    }
  }

  /**
   * Analyze a config file
   */
  async analyzeConfigFile(filePath, relativePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      
      // Initialize structure if doesn't exist
      if (!this.projectStructure.config) {
        this.projectStructure.config = {};
      }
      
      const configInfo = {
        path: relativePath,
        settings: {}
      };
      
      const fileExt = path.extname(filePath).toLowerCase();
      
      if (fileExt === '.json') {
        try {
          configInfo.settings = JSON.parse(content);
        } catch (err) {
          if (this.config.verbose) {
            console.warn(`Error parsing JSON config file ${filePath}:`, err);
          }
        }
      } else if (fileExt === '.js' || fileExt === '.mjs') {
        // Extract commonJS or ES6 exports (simplified approach)
        const exportPattern = /(?:module\.)?exports(?:\.(\w+))?\s*=\s*({[^;]+}|[^;]+)/g;
        let exportMatch;
        
        while ((exportMatch = exportPattern.exec(content)) !== null) {
          const key = exportMatch[1] || 'default';
          const valueStr = exportMatch[2];
          
          if (valueStr.startsWith('{')) {
            try {
              // Very simple object property extractor (not a full parser)
              const properties = {};
              const propertyPattern = /(\w+)\s*:\s*(['"]?[^,}]+['"]?)/g;
              let propertyMatch;
              
              while ((propertyMatch = propertyPattern.exec(valueStr)) !== null) {
                const propKey = propertyMatch[1];
                let propValue = propertyMatch[2].replace(/['"]/g, '');
                
                // Try to convert to appropriate type
                if (!isNaN(propValue)) {
                  propValue = Number(propValue);
                } else if (propValue === 'true') {
                  propValue = true;
                } else if (propValue === 'false') {
                  propValue = false;
                }
                
                properties[propKey] = propValue;
              }
              
              configInfo.settings[key] = properties;
            } catch (err) {
              if (this.config.verbose) {
                console.warn(`Error parsing JS config object in ${filePath}:`, err);
              }
            }
          } else {
            // Simple assignment
            try {
              let value = valueStr.trim();
              
              // Try to convert to appropriate type
              if (!isNaN(value)) {
                value = Number(value);
              } else if (value === 'true') {
                value = true;
              } else if (value === 'false') {
                value = false;
              } else {
                // Try to extract string value
                const stringMatch = /['"]([^'"]+)['"]/.exec(value);
                if (stringMatch) {
                  value = stringMatch[1];
                }
              }
              
              configInfo.settings[key] = value;
            } catch (err) {
              if (this.config.verbose) {
                console.warn(`Error parsing JS config value in ${filePath}:`, err);
              }
            }
          }
        }
      } else if (fileExt === '.env' || filePath.includes('.env.')) {
        // Parse .env files
        const envEntries = {};
        const lines = content.split('\n');
        
        for (const line of lines) {
          if (line.trim() && !line.startsWith('#')) {
            const parts = line.split('=');
            if (parts.length >= 2) {
              const key = parts[0].trim();
              const value = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
              envEntries[key] = value;
            }
          }
        }
        
        configInfo.settings = envEntries;
      }
      
      this.projectStructure.config[relativePath] = configInfo;
    } catch (err) {
      if (this.config.verbose) {
        console.error(`Error analyzing config file ${filePath}:`, err);
      }
    }
  }

  /**
   * Organize results into a structured format
   */
  organizeResults() {
    return {
      fileTypes: this.fileTypes,
      fileStats: this.fileStats,
      dependencies: this.dependencies,
      projectStructure: this.projectStructure
    };
  }

  /**
   * Generate a report in the requested format
   */
  async generateReport(analysisResult, format) {
    const outputFilename = path.join(this.config.outputDir, `PROJECT_STRUCTURE_REPORT.${format}`);
    console.log("PROJECT_STRUCTURE_REPORT")
    let content = '';
    
    switch (format.toLowerCase()) {
      case 'json':
        content = JSON.stringify(analysisResult, null, 2);
        break;
        
      case 'html':
        content = this.generateHtmlReport(analysisResult);
        break;
        
      case 'markdown':
      default:
        content = this.generateMarkdownReport(analysisResult);
        break;
    }
    
    await fs.writeFile(outputFilename, content);
    
    return outputFilename;
  }

  /**
   * Generate a Markdown report
   */
  generateMarkdownReport(analysisResult) {
    let markdown = `# Project Summary Report\n\n`;
    markdown += `Generated on: ${new Date().toLocaleString()}\n\n`;
    
    // Overview
    markdown += `## Overview\n\n`;
    
    // File Counts
    markdown += `### File Counts\n\n`;
    markdown += `| File Type | Count |\n`;
    markdown += `|-----------|-------|\n`;
    markdown += `| Routes | ${analysisResult.fileTypes.routes.length} |\n`;
    markdown += `| Controllers | ${analysisResult.fileTypes.controllers.length} |\n`;
    markdown += `| Middleware | ${analysisResult.fileTypes.middleware.length} |\n`;
    markdown += `| Models | ${analysisResult.fileTypes.models.length} |\n`;
    markdown += `| Views | ${analysisResult.fileTypes.views.length} |\n`;
    markdown += `| Utils | ${analysisResult.fileTypes.utils.length} |\n`;
    markdown += `| Config | ${analysisResult.fileTypes.config.length} |\n`;
    markdown += `| Public JS | ${analysisResult.fileTypes.public.js.length} |\n`;
    markdown += `| Public CSS | ${analysisResult.fileTypes.public.css.length} |\n`;
    markdown += `| Public Other | ${analysisResult.fileTypes.public.other.length} |\n`;
    markdown += `| Tests | ${analysisResult.fileTypes.tests.length} |\n`;
    markdown += `| Other | ${analysisResult.fileTypes.other.length} |\n\n`;
    
    // Dependencies
    if (analysisResult.dependencies && analysisResult.dependencies.dependencies) {
      markdown += `### Dependencies\n\n`;
      markdown += `${Object.keys(analysisResult.dependencies.dependencies).length} production dependencies and ${Object.keys(analysisResult.dependencies.devDependencies || {}).length} development dependencies.\n\n`;
      
      markdown += `#### Main Dependencies\n\n`;
      for (const [dep, version] of Object.entries(analysisResult.dependencies.dependencies)) {
        markdown += `- ${dep}: ${version}\n`;
      }
      markdown += `\n`;
    }
    
    // Routes
    if (analysisResult.projectStructure.routes && Object.keys(analysisResult.projectStructure.routes).length > 0) {
      markdown += `## Routes\n\n`;
      
      for (const [routePath, routeInfo] of Object.entries(analysisResult.projectStructure.routes)) {
        markdown += `### ${routePath}\n\n`;
        
        if (routeInfo.endpoints && routeInfo.endpoints.length > 0) {
          markdown += `| Method | Path | Handler |\n`;
          markdown += `|--------|------|--------|\n`;
          
          for (const endpoint of routeInfo.endpoints) {
            markdown += `| ${endpoint.method} | ${endpoint.path} | ${endpoint.handler} |\n`;
          }
          
          markdown += `\n`;
        }
        
        if (routeInfo.connectedControllers && routeInfo.connectedControllers.length > 0) {
          markdown += `Connected Controllers:\n\n`;
          
          for (const controller of routeInfo.connectedControllers) {
            markdown += `- ${controller}\n`;
          }
          
          markdown += `\n`;
        }
      }
    }
    
    // Controllers
    if (analysisResult.projectStructure.controllers && Object.keys(analysisResult.projectStructure.controllers).length > 0) {
      markdown += `## Controllers\n\n`;
      
      for (const [controllerPath, controllerInfo] of Object.entries(analysisResult.projectStructure.controllers)) {
        markdown += `### ${controllerPath}\n\n`;
        
        if (controllerInfo.functions && controllerInfo.functions.length > 0) {
          markdown += `#### Exported Functions\n\n`;
          
          for (const func of controllerInfo.functions) {
            markdown += `- \`${func.name}\`\n`;
            
            if (func.documentation) {
              markdown += `  - ${func.documentation.replace(/\n/g, '\n  - ')}\n`;
            }
          }
          
          markdown += `\n`;
        }
        
        if (controllerInfo.usedModels && controllerInfo.usedModels.length > 0) {
          markdown += `#### Used Models\n\n`;
          
          for (const model of controllerInfo.usedModels) {
            markdown += `- ${model}\n`;
          }
          
          markdown += `\n`;
        }
      }
    }
    
    // Middleware
    if (analysisResult.projectStructure.middleware && Object.keys(analysisResult.projectStructure.middleware).length > 0) {
      markdown += `## Middleware\n\n`;
      
      for (const [middlewarePath, middlewareInfo] of Object.entries(analysisResult.projectStructure.middleware)) {
        markdown += `### ${middlewarePath}\n\n`;
        markdown += `Purpose: ${middlewareInfo.purpose}\n\n`;
        
        if (middlewareInfo.functions && middlewareInfo.functions.length > 0) {
          markdown += `#### Functions\n\n`;
          
          for (const func of middlewareInfo.functions) {
            markdown += `- \`${func.name}\`\n`;
            
            if (func.documentation) {
              markdown += `  - ${func.documentation.replace(/\n/g, '\n  - ')}\n`;
            }
            
            if (func.validatesFields && func.validatesFields.length > 0) {
              markdown += `  - Validates: ${func.validatesFields.join(', ')}\n`;
            }
          }
          
          markdown += `\n`;
        }
      }
    }
    
    // Models
    if (analysisResult.projectStructure.models && Object.keys(analysisResult.projectStructure.models).length > 0) {
      markdown += `## Models\n\n`;
      
      for (const [modelPath, modelInfo] of Object.entries(analysisResult.projectStructure.models)) {
        markdown += `### ${modelInfo.name} (${modelPath})\n\n`;
        
        if (modelInfo.fields && Object.keys(modelInfo.fields).length > 0) {
          markdown += `#### Schema Fields\n\n`;
          markdown += `| Field | Type | Required | Unique | Default | Other Rules |\n`;
          markdown += `|-------|------|----------|--------|---------|-------------|\n`;
          
          for (const [fieldName, fieldInfo] of Object.entries(modelInfo.fields)) {
            const validation = fieldInfo.validation || {};
            
            let otherRules = [];
            
            if (validation.enum) {
              otherRules.push(`enum: [${validation.enum.join(', ')}]`);
            }
            
            if (validation.min !== undefined) {
              otherRules.push(`min: ${validation.min}`);
            }
            
            if (validation.max !== undefined) {
              otherRules.push(`max: ${validation.max}`);
            }
            
            markdown += `| ${fieldName} | ${fieldInfo.type} | ${validation.required ? 'Yes' : 'No'} | ${validation.unique ? 'Yes' : 'No'} | ${validation.default || '-'} | ${otherRules.join(', ') || '-'} |\n`;
          }
          
          markdown += `\n`;
        }
        
        if (modelInfo.hooks && modelInfo.hooks.length > 0) {
          markdown += `#### Hooks\n\n`;
          
          for (const hook of modelInfo.hooks) {
            markdown += `- ${hook.type} '${hook.action}'\n`;
          }
          
          markdown += `\n`;
        }
        
        if (modelInfo.methods && modelInfo.methods.length > 0) {
          markdown += `#### Methods\n\n`;
          
          for (const method of modelInfo.methods) {
            markdown += `- \`${method}\`\n`;
          }
          
          markdown += `\n`;
        }
      }
    }
    
    // Utilities
    if (analysisResult.projectStructure.utils && Object.keys(analysisResult.projectStructure.utils).length > 0) {
      markdown += `## Utilities\n\n`;
      
      for (const [utilPath, utilInfo] of Object.entries(analysisResult.projectStructure.utils)) {
        markdown += `### ${utilPath}\n\n`;
        markdown += `Purpose: ${utilInfo.purpose}\n\n`;
        
        if (utilInfo.functions && utilInfo.functions.length > 0) {
          markdown += `#### Functions\n\n`;
          
          for (const func of utilInfo.functions) {
            markdown += `- \`${func.name}\`\n`;
            
            if (func.documentation) {
              markdown += `  - ${func.documentation.replace(/\n/g, '\n  - ')}\n`;
            }
          }
          
          markdown += `\n`;
        }
      }
    }
    
    // Views
    if (analysisResult.projectStructure.views && Object.keys(analysisResult.projectStructure.views).length > 0) {
      markdown += `## Views\n\n`;
      
      for (const [viewPath, viewInfo] of Object.entries(analysisResult.projectStructure.views)) {
        markdown += `### ${viewPath}\n\n`;
        
        if (viewInfo.linkedScripts && viewInfo.linkedScripts.length > 0) {
          markdown += `#### Linked Scripts\n\n`;
          
          for (const script of viewInfo.linkedScripts) {
            markdown += `- ${script}\n`;
          }
          
          markdown += `\n`;
        }
        
        if (viewInfo.linkedStyles && viewInfo.linkedStyles.length > 0) {
          markdown += `#### Linked Styles\n\n`;
          
          for (const style of viewInfo.linkedStyles) {
            markdown += `- ${style}\n`;
          }
          
          markdown += `\n`;
        }
        
        if (viewInfo.components && viewInfo.components.length > 0) {
          markdown += `#### Components\n\n`;
          markdown += `| Component | Source |\n`;
          markdown += `|-----------|--------|\n`;
          
          for (const component of viewInfo.components) {
            markdown += `| ${component.name} | ${component.source} |\n`;
          }
          
          markdown += `\n`;
        }
      }
    }
    
    // Public JS
    if (analysisResult.projectStructure.public && analysisResult.projectStructure.public.js && 
        Object.keys(analysisResult.projectStructure.public.js).length > 0) {
      markdown += `## Public JavaScript\n\n`;
      
      for (const [jsPath, jsInfo] of Object.entries(analysisResult.projectStructure.public.js)) {
        markdown += `### ${jsPath}\n\n`;
        
        if (jsInfo.functions && jsInfo.functions.length > 0) {
          markdown += `#### Functions\n\n`;
          markdown += `- ${jsInfo.functions.join(', ')}\n\n`;
        }
        
        if (jsInfo.eventListeners && jsInfo.eventListeners.length > 0) {
          markdown += `#### Event Listeners\n\n`;
          markdown += `- ${jsInfo.eventListeners.join(', ')}\n\n`;
        }
        
        if (jsInfo.selectors && jsInfo.selectors.length > 0) {
          markdown += `#### DOM Selectors\n\n`;
          markdown += `- ${jsInfo.selectors.join(', ')}\n\n`;
        }
        
        if (jsInfo.imports && jsInfo.imports.length > 0) {
          markdown += `#### Imports\n\n`;
          markdown += `- ${jsInfo.imports.join(', ')}\n\n`;
        }
      }
    }
    
    // Public CSS
    if (analysisResult.projectStructure.public && analysisResult.projectStructure.public.css && 
        Object.keys(analysisResult.projectStructure.public.css).length > 0) {
      markdown += `## Public CSS\n\n`;
      
      for (const [cssPath, cssInfo] of Object.entries(analysisResult.projectStructure.public.css)) {
        markdown += `### ${cssPath}\n\n`;
        
        if (cssInfo.selectors && cssInfo.selectors.length > 0) {
          const topSelectors = cssInfo.selectors.slice(0, 10);
          markdown += `#### Top Selectors (${cssInfo.selectors.length} total)\n\n`;
          markdown += `- ${topSelectors.join(', ')}${cssInfo.selectors.length > 10 ? ', ...' : ''}\n\n`;
        }
        
        if (cssInfo.mediaQueries && cssInfo.mediaQueries.length > 0) {
          markdown += `#### Media Queries\n\n`;
          markdown += `- ${cssInfo.mediaQueries.join(', ')}\n\n`;
        }
        
        if (cssInfo.imports && cssInfo.imports.length > 0) {
          markdown += `#### Imports\n\n`;
          markdown += `- ${cssInfo.imports.join(', ')}\n\n`;
        }
      }
    }
    
    // File Statistics
    if (analysisResult.fileStats && Object.keys(analysisResult.fileStats).length > 0) {
      markdown += `## File Statistics\n\n`;
      markdown += `| File | Size (bytes) | Lines | Last Modified |\n`;
      markdown += `|------|--------------|-------|---------------|\n`;
      
      // Sort by file size, largest first
      const sortedFiles = Object.entries(analysisResult.fileStats)
        .sort((a, b) => b[1].size - a[1].size)
        .slice(0, 50); // Limit to top 50 files to avoid making the report too long
      
      for (const [filePath, stats] of sortedFiles) {
        const lastModified = new Date(stats.lastModified).toLocaleString();
        markdown += `| ${filePath} | ${stats.size} | ${stats.lineCount || 'N/A'} | ${lastModified} |\n`;
      }
      
      if (Object.keys(analysisResult.fileStats).length > 50) {
        markdown += `\n*Note: Showing only the 50 largest files.*\n`;
      }
    }
    
    return markdown;
  }

  /**
   * Generate an HTML report
   */
  generateHtmlReport(analysisResult) {
    let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Project Summary Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 {
      text-align: center;
      border-bottom: 2px solid #333;
      padding-bottom: 10px;
      margin-bottom: 30px;
    }
    h2 {
      border-bottom: 1px solid #ddd;
      padding-bottom: 5px;
      margin-top: 30px;
      color: #0066cc;
    }
    h3 {
      margin-top: 20px;
      color: #444;
    }
    h4 {
      margin-top: 15px;
      color: #666;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th, td {
      padding: 8px 12px;
      border: 1px solid #ddd;
      text-align: left;
    }
    th {
      background-color: #f2f2f2;
    }
    tr:nth-child(even) {
      background-color: #f9f9f9;
    }
    .summary-card {
      background-color: #f5f5f5;
      border-radius: 5px;
      padding: 15px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .file-path {
      font-family: monospace;
      color: #555;
    }
    .function-name {
      font-family: monospace;
      font-weight: bold;
    }
    .section-nav {
      background-color: #f8f8f8;
      padding: 10px;
      border-radius: 5px;
      margin-bottom: 30px;
    }
    .section-nav a {
      display: inline-block;
      margin-right: 15px;
      color: #0066cc;
      text-decoration: none;
    }
    .section-nav a:hover {
      text-decoration: underline;
    }
    .collapsible {
      cursor: pointer;
      padding: 10px;
      width: 100%;
      border: none;
      text-align: left;
      outline: none;
      font-size: 16px;
      background-color: #f1f1f1;
      margin-bottom: 1px;
    }
    .active, .collapsible:hover {
      background-color: #ddd;
    }
    .collapsible:after {
      content: '\\002B';
      font-weight: bold;
      float: right;
      margin-left: 5px;
    }
    .active:after {
      content: "\\2212";
    }
    .content {
      padding: 0 18px;
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.2s ease-out;
      background-color: #ffffff;
    }
    .highlight {
      background-color: #ffffcc;
    }
  </style>
</head>
<body>
  <h1>Project Summary Report</h1>
  <p>Generated on: ${new Date().toLocaleString()}</p>
  
  <div class="section-nav">
    <strong>Jump to:</strong>
    <a href="#overview">Overview</a>
    ${analysisResult.projectStructure.routes && Object.keys(analysisResult.projectStructure.routes).length > 0 ? 
      '<a href="#routes">Routes</a>' : ''}
    ${analysisResult.projectStructure.controllers && Object.keys(analysisResult.projectStructure.controllers).length > 0 ? 
      '<a href="#controllers">Controllers</a>' : ''}
    ${analysisResult.projectStructure.models && Object.keys(analysisResult.projectStructure.models).length > 0 ? 
      '<a href="#models">Models</a>' : ''}
    ${analysisResult.projectStructure.middleware && Object.keys(analysisResult.projectStructure.middleware).length > 0 ? 
      '<a href="#middleware">Middleware</a>' : ''}
    ${analysisResult.projectStructure.utils && Object.keys(analysisResult.projectStructure.utils).length > 0 ? 
      '<a href="#utils">Utilities</a>' : ''}
    ${analysisResult.projectStructure.views && Object.keys(analysisResult.projectStructure.views).length > 0 ? 
      '<a href="#views">Views</a>' : ''}
    ${analysisResult.projectStructure.public && analysisResult.projectStructure.public.js && 
      Object.keys(analysisResult.projectStructure.public.js).length > 0 ? 
      '<a href="#js">Public JS</a>' : ''}
    ${analysisResult.projectStructure.public && analysisResult.projectStructure.public.css && 
      Object.keys(analysisResult.projectStructure.public.css).length > 0 ? 
      '<a href="#css">Public CSS</a>' : ''}
    <a href="#stats">File Stats</a>
  </div>
  
  <h2 id="overview">Overview</h2>
  
  <div class="summary-card">
    <h3>File Counts</h3>
    <table>
      <tr><th>File Type</th><th>Count</th></tr>
      <tr><td>Routes</td><td>${analysisResult.fileTypes.routes.length}</td></tr>
      <tr><td>Controllers</td><td>${analysisResult.fileTypes.controllers.length}</td></tr>
      <tr><td>Middleware</td><td>${analysisResult.fileTypes.middleware.length}</td></tr>
      <tr><td>Models</td><td>${analysisResult.fileTypes.models.length}</td></tr>
      <tr><td>Views</td><td>${analysisResult.fileTypes.views.length}</td></tr>
      <tr><td>Utils</td><td>${analysisResult.fileTypes.utils.length}</td></tr>
      <tr><td>Config</td><td>${analysisResult.fileTypes.config.length}</td></tr>
      <tr><td>Public JS</td><td>${analysisResult.fileTypes.public.js.length}</td></tr>
      <tr><td>Public CSS</td><td>${analysisResult.fileTypes.public.css.length}</td></tr>
      <tr><td>Public Other</td><td>${analysisResult.fileTypes.public.other.length}</td></tr>
      <tr><td>Tests</td><td>${analysisResult.fileTypes.tests.length}</td></tr>
      <tr><td>Other</td><td>${analysisResult.fileTypes.other.length}</td></tr>
    </table>
  </div>
  `;
  
  // Dependencies
  if (analysisResult.dependencies && analysisResult.dependencies.dependencies) {
    html += `
    <div class="summary-card">
      <h3>Dependencies</h3>
      <p>${Object.keys(analysisResult.dependencies.dependencies).length} production dependencies and ${Object.keys(analysisResult.dependencies.devDependencies || {}).length} development dependencies.</p>
      
      <button class="collapsible">Main Dependencies</button>
      <div class="content">
        <table>
          <tr><th>Package</th><th>Version</th></tr>
    `;
    
    for (const [dep, version] of Object.entries(analysisResult.dependencies.dependencies)) {
      html += `<tr><td>${dep}</td><td>${version}</td></tr>`;
    }
    
    html += `
        </table>
      </div>
    </div>
    `;
  }
  
  // Routes
  if (analysisResult.projectStructure.routes && Object.keys(analysisResult.projectStructure.routes).length > 0) {
    html += `<h2 id="routes">Routes</h2>`;
    
    for (const [routePath, routeInfo] of Object.entries(analysisResult.projectStructure.routes)) {
      html += `
      <button class="collapsible">${routePath}</button>
      <div class="content">
      `;
      
      if (routeInfo.endpoints && routeInfo.endpoints.length > 0) {
        html += `
        <h4>Endpoints</h4>
        <table>
          <tr><th>Method</th><th>Path</th><th>Handler</th></tr>
        `;
        
        for (const endpoint of routeInfo.endpoints) {
          html += `<tr><td>${endpoint.method}</td><td>${endpoint.path}</td><td class="function-name">${endpoint.handler}</td></tr>`;
        }
        
        html += `</table>`;
      }
      
      if (routeInfo.connectedControllers && routeInfo.connectedControllers.length > 0) {
        html += `
        <h4>Connected Controllers</h4>
        <ul>
        `;
        
        for (const controller of routeInfo.connectedControllers) {
          html += `<li class="file-path">${controller}</li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Controllers
  if (analysisResult.projectStructure.controllers && Object.keys(analysisResult.projectStructure.controllers).length > 0) {
    html += `<h2 id="controllers">Controllers</h2>`;
    
    for (const [controllerPath, controllerInfo] of Object.entries(analysisResult.projectStructure.controllers)) {
      html += `
      <button class="collapsible">${controllerPath}</button>
      <div class="content">
      `;
      
      if (controllerInfo.functions && controllerInfo.functions.length > 0) {
        html += `<h4>Exported Functions</h4><ul>`;
        
        for (const func of controllerInfo.functions) {
          html += `<li><span class="function-name">${func.name}</span>`;
          
          if (func.documentation) {
            html += `<p>${func.documentation}</p>`;
          }
          
          html += `</li>`;
        }
        
        html += `</ul>`;
      }
      
      if (controllerInfo.usedModels && controllerInfo.usedModels.length > 0) {
        html += `
        <h4>Used Models</h4>
        <ul>
        `;
        
        for (const model of controllerInfo.usedModels) {
          html += `<li>${model}</li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Middleware
  if (analysisResult.projectStructure.middleware && Object.keys(analysisResult.projectStructure.middleware).length > 0) {
    html += `<h2 id="middleware">Middleware</h2>`;
    
    for (const [middlewarePath, middlewareInfo] of Object.entries(analysisResult.projectStructure.middleware)) {
      html += `
      <button class="collapsible">${middlewarePath} <span style="color: #666;">(${middlewareInfo.purpose})</span></button>
      <div class="content">
      `;
      
      if (middlewareInfo.functions && middlewareInfo.functions.length > 0) {
        html += `<h4>Functions</h4><ul>`;
        
        for (const func of middlewareInfo.functions) {
          html += `<li><span class="function-name">${func.name}</span>`;
          
          if (func.documentation) {
            html += `<p>${func.documentation}</p>`;
          }
          
          if (func.validatesFields && func.validatesFields.length > 0) {
            html += `<p>Validates: ${func.validatesFields.join(', ')}</p>`;
          }
          
          html += `</li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Models
  if (analysisResult.projectStructure.models && Object.keys(analysisResult.projectStructure.models).length > 0) {
    html += `<h2 id="models">Models</h2>`;
    
    for (const [modelPath, modelInfo] of Object.entries(analysisResult.projectStructure.models)) {
      html += `
      <button class="collapsible">${modelInfo.name} <span class="file-path">(${modelPath})</span></button>
      <div class="content">
      `;
      
      if (modelInfo.fields && Object.keys(modelInfo.fields).length > 0) {
        html += `
        <h4>Schema Fields</h4>
        <table>
          <tr><th>Field</th><th>Type</th><th>Required</th><th>Unique</th><th>Default</th><th>Other Rules</th></tr>
        `;
        
        for (const [fieldName, fieldInfo] of Object.entries(modelInfo.fields)) {
          const validation = fieldInfo.validation || {};
          
          let otherRules = [];
          
          if (validation.enum) {
            otherRules.push(`enum: [${validation.enum.join(', ')}]`);
          }
          
          if (validation.min !== undefined) {
            otherRules.push(`min: ${validation.min}`);
          }
          
          if (validation.max !== undefined) {
            otherRules.push(`max: ${validation.max}`);
          }
          
          html += `
          <tr>
            <td>${fieldName}</td>
            <td>${fieldInfo.type}</td>
            <td>${validation.required ? 'Yes' : 'No'}</td>
            <td>${validation.unique ? 'Yes' : 'No'}</td>
            <td>${validation.default || '-'}</td>
            <td>${otherRules.join(', ') || '-'}</td>
          </tr>
          `;
        }
        
        html += `</table>`;
      }
      
      if (modelInfo.hooks && modelInfo.hooks.length > 0) {
        html += `
        <h4>Hooks</h4>
        <ul>
        `;
        
        for (const hook of modelInfo.hooks) {
          html += `<li>${hook.type} '${hook.action}'</li>`;
        }
        
        html += `</ul>`;
      }
      
      if (modelInfo.methods && modelInfo.methods.length > 0) {
        html += `
        <h4>Methods</h4>
        <ul>
        `;
        
        for (const method of modelInfo.methods) {
          html += `<li><span class="function-name">${method}</span></li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Utilities
  if (analysisResult.projectStructure.utils && Object.keys(analysisResult.projectStructure.utils).length > 0) {
    html += `<h2 id="utils">Utilities</h2>`;
    
    for (const [utilPath, utilInfo] of Object.entries(analysisResult.projectStructure.utils)) {
      html += `
      <button class="collapsible">${utilPath} <span style="color: #666;">(${utilInfo.purpose})</span></button>
      <div class="content">
      `;
      
      if (utilInfo.functions && utilInfo.functions.length > 0) {
        html += `<h4>Functions</h4><ul>`;
        
        for (const func of utilInfo.functions) {
          html += `<li><span class="function-name">${func.name}</span>`;
          
          if (func.documentation) {
            html += `<p>${func.documentation}</p>`;
          }
          
          html += `</li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Views
  if (analysisResult.projectStructure.views && Object.keys(analysisResult.projectStructure.views).length > 0) {
    html += `<h2 id="views">Views</h2>`;
    
    for (const [viewPath, viewInfo] of Object.entries(analysisResult.projectStructure.views)) {
      html += `
      <button class="collapsible">${viewPath}</button>
      <div class="content">
      `;
      
      if (viewInfo.linkedScripts && viewInfo.linkedScripts.length > 0) {
        html += `
        <h4>Linked Scripts</h4>
        <ul>
        `;
        
        for (const script of viewInfo.linkedScripts) {
          html += `<li class="file-path">${script}</li>`;
        }
        
        html += `</ul>`;
      }
      
      if (viewInfo.linkedStyles && viewInfo.linkedStyles.length > 0) {
        html += `
        <h4>Linked Styles</h4>
        <ul>
        `;
        
        for (const style of viewInfo.linkedStyles) {
          html += `<li class="file-path">${style}</li>`;
        }
        
        html += `</ul>`;
      }
      
      if (viewInfo.components && viewInfo.components.length > 0) {
        html += `
        <h4>Components</h4>
        <table>
          <tr><th>Component</th><th>Source</th></tr>
        `;
        
        for (const component of viewInfo.components) {
          html += `<tr><td>${component.name}</td><td class="file-path">${component.source}</td></tr>`;
        }
        
        html += `</table>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Public JS
  if (analysisResult.projectStructure.public && analysisResult.projectStructure.public.js && 
      Object.keys(analysisResult.projectStructure.public.js).length > 0) {
    html += `<h2 id="js">Public JavaScript</h2>`;
    
    for (const [jsPath, jsInfo] of Object.entries(analysisResult.projectStructure.public.js)) {
      html += `
      <button class="collapsible">${jsPath}</button>
      <div class="content">
      `;
      
      if (jsInfo.functions && jsInfo.functions.length > 0) {
        html += `
        <h4>Functions</h4>
        <p class="function-name">${jsInfo.functions.join(', ')}</p>
        `;
      }
      
      if (jsInfo.eventListeners && jsInfo.eventListeners.length > 0) {
        html += `
        <h4>Event Listeners</h4>
        <p>${jsInfo.eventListeners.join(', ')}</p>
        `;
      }
      
      if (jsInfo.selectors && jsInfo.selectors.length > 0) {
        html += `
        <h4>DOM Selectors</h4>
        <p>${jsInfo.selectors.join(', ')}</p>
        `;
      }
      
      if (jsInfo.imports && jsInfo.imports.length > 0) {
        html += `
        <h4>Imports</h4>
        <ul>
        `;
        
        for (const importPath of jsInfo.imports) {
          html += `<li class="file-path">${importPath}</li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // Public CSS
  if (analysisResult.projectStructure.public && analysisResult.projectStructure.public.css && 
      Object.keys(analysisResult.projectStructure.public.css).length > 0) {
    html += `<h2 id="css">Public CSS</h2>`;
    
    for (const [cssPath, cssInfo] of Object.entries(analysisResult.projectStructure.public.css)) {
      html += `
      <button class="collapsible">${cssPath}</button>
      <div class="content">
      `;
      
      if (cssInfo.selectors && cssInfo.selectors.length > 0) {
        const topSelectors = cssInfo.selectors.slice(0, 20);
        html += `
        <h4>Top Selectors (${cssInfo.selectors.length} total)</h4>
        <p>${topSelectors.join(', ')}${cssInfo.selectors.length > 20 ? ', ...' : ''}</p>
        `;
      }
      
      if (cssInfo.mediaQueries && cssInfo.mediaQueries.length > 0) {
        html += `
        <h4>Media Queries</h4>
        <ul>
        `;
        
        for (const query of cssInfo.mediaQueries) {
          html += `<li><code>${query}</code></li>`;
        }
        
        html += `</ul>`;
      }
      
      if (cssInfo.imports && cssInfo.imports.length > 0) {
        html += `
        <h4>Imports</h4>
        <ul>
        `;
        
        for (const importPath of cssInfo.imports) {
          html += `<li class="file-path">${importPath}</li>`;
        }
        
        html += `</ul>`;
      }
      
      html += `</div>`;
    }
  }
  
  // File Statistics
  if (analysisResult.fileStats && Object.keys(analysisResult.fileStats).length > 0) {
    html += `<h2 id="stats">File Statistics</h2>`;
    
    html += `
    <p>Total Files: ${Object.keys(analysisResult.fileStats).length}</p>
    
    <table>
      <tr><th>File</th><th>Size (bytes)</th><th>Lines</th><th>Last Modified</th></tr>
    `;
    
    // Sort by file size, largest first
    const sortedFiles = Object.entries(analysisResult.fileStats)
      .sort((a, b) => b[1].size - a[1].size)
      .slice(0, 50); // Limit to top 50 files to avoid making the report too long
    
    for (const [filePath, stats] of sortedFiles) {
      const lastModified = new Date(stats.lastModified).toLocaleString();
      html += `
      <tr>
        <td class="file-path">${filePath}</td>
        <td>${stats.size}</td>
        <td>${stats.lineCount || 'N/A'}</td>
        <td>${lastModified}</td>
      </tr>
      `;
    }
    
    html += `</table>`;
    
    if (Object.keys(analysisResult.fileStats).length > 50) {
      html += `<p><em>Note: Showing only the 50 largest files.</em></p>`;
    }
  }
  
  // Add JavaScript for collapsible sections
  html += `
  <script>
    var coll = document.getElementsByClassName("collapsible");
    for (var i = 0; i < coll.length; i++) {
      coll[i].addEventListener("click", function() {
        this.classList.toggle("active");
        var content = this.nextElementSibling;
        if (content.style.maxHeight) {
          content.style.maxHeight = null;
        } else {
          content.style.maxHeight = content.scrollHeight + "px";
        } 
      });
    }
    
    // Search functionality
    function searchReport() {
      var input, filter, sections, i, txtValue;
      input = document.getElementById("searchInput");
      filter = input.value.toUpperCase();
      
      // Remove all highlights first
      var highlights = document.querySelectorAll('.highlight');
      for (var i = 0; i < highlights.length; i++) {
        highlights[i].classList.remove('highlight');
      }
      
      if (filter.length < 2) return; // Don't search for very short terms
      
      // Search in all content
      var elements = document.querySelectorAll('td, li, p, h3, h4');
      var found = false;
      
      for (var i = 0; i < elements.length; i++) {
        var element = elements[i];
        txtValue = element.textContent || element.innerText;
        
        if (txtValue.toUpperCase().indexOf(filter) > -1) {
          // Highlight the element
          element.classList.add('highlight');
          
          // Expand the section if it's inside a collapsible
          var parent = element.closest('.content');
          if (parent) {
            parent.style.maxHeight = parent.scrollHeight + "px";
            var button = parent.previousElementSibling;
            if (button && button.classList.contains('collapsible')) {
              button.classList.add('active');
            }
          }
          
          found = true;
        }
      }
      
      document.getElementById('searchResults').style.display = found ? 'none' : 'block';
    }
  </script>
</body>
</html>`;

    return html;
  }
}

/**
 * Utility class to help with dependency analysis
 */
class DependencyAnalyzer {
  constructor() {
    this.dependencyGraph = {};
  }

  /**
   * Add a dependency to the graph
   */
  addDependency(source, target) {
    if (!this.dependencyGraph[source]) {
      this.dependencyGraph[source] = [];
    }
    
    if (!this.dependencyGraph[source].includes(target)) {
      this.dependencyGraph[source].push(target);
    }
  }

  /**
   * Get all direct dependencies of a module
   */
  getDependencies(module) {
    return this.dependencyGraph[module] || [];
  }

  /**
   * Get all transitive dependencies of a module
   */
  getAllDependencies(module, visited = new Set()) {
    if (visited.has(module)) {
      return Array.from(visited);
    }
    
    visited.add(module);
    
    const directDeps = this.getDependencies(module);
    
    for (const dep of directDeps) {
      this.getAllDependencies(dep, visited);
    }
    
    return Array.from(visited);
  }
}

/**
 * Create an auto-run wrapper that can be appended to app.js
 * @param {string} projectRoot - The project root directory path
 * @param {Object} options - Options for the analyzer
 * @returns {string} - The code to add to app.js
 */
export function createAutoRunWrapper(projectRoot, options = {}) {
  const defaultOptions = {
    format: options.format || 'markdown',
    outputDir: options.outputDir || path.join(projectRoot, 'docs'),
    verbose: options.verbose || false
  };
  
  return `
// Auto-generated project documentation runner
import { writeProjectSummary } from './devhelper/projectSummaryHelper.js';

// Run the analysis when the app starts
(async function() {
  try {
    console.log('Generating project documentation...');
    await writeProjectSummary(process.cwd(), ${JSON.stringify(defaultOptions)});
    console.log('Project documentation generated successfully!');
  } catch (err) {
    console.error('Error generating project documentation:', err);
  }
})();
`;
}