/**
 * GlobalAwareness - Advanced Project Scanner 
 * Detects and analyzes all files in a project with detailed reporting options PROJECT_SUMMARY
 */

import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';

class GlobalAwareness {
  constructor(config = {}) {
    // Default configuration
    this.config = {
      excludeDirs: ['.git', 'node_modules', 'dist', 'build', '.next', '.vscode'],
      // Default extensions (expanded from original list)
      allowedExtensions: [
        // JavaScript ecosystem
        '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
        // Web dev
        '.html', '.css', '.scss', '.less', '.svg',
        // Templates
        '.ejs', '.hbs', '.pug', '.jade',
        // Data
        '.json', '.yml', '.yaml', '.env', '.md', '.mdx',
        // Config
        '.babelrc', '.eslintrc', '.prettierrc', '.gitignore',
        // Add custom extensions here
      ],
      maxPreviewLines: 8,
      maxLineLength: 150,
      maxLinesPerFile: 5000,
      maxFileSize: 5 * 1024 * 1024, // 5MB
      ...config
    };

    // Analysis results
    this.stats = {
      totalFiles: 0,
      totalLines: 0,
      totalSize: 0,
      filesByExtension: {},
      largestFiles: [],
      dependencies: new Set(),
      imports: new Set(),
    };

    // Scan results
    this.output = [];
  }

  sanitizeLine(line) {
    return line.replace(/[^\x20-\x7E]/g, '').slice(0, this.config.maxLineLength);
  }

  shouldSkipDirectory(dirName) {
    return this.config.excludeDirs.includes(dirName);
  }

  shouldProcessFile(filePath) {
    // Process if extension is allowed or "all" extensions are allowed
    const ext = path.extname(filePath);
    const stats = fs.statSync(filePath);
    
    if (stats.size > this.config.maxFileSize) {
      return false;
    }
    
    if (this.config.allowedExtensions === 'all') {
      return true;
    }
    
    return this.config.allowedExtensions.includes(ext);
  }

  extractDependencies(content, filePath) {
    const ext = path.extname(filePath);
    
    // Extract npm dependencies from package.json
    if (path.basename(filePath) === 'package.json') {
      try {
        const pkg = JSON.parse(content);
        if (pkg.dependencies) {
          Object.keys(pkg.dependencies).forEach(dep => 
            this.stats.dependencies.add(dep));
        }
        if (pkg.devDependencies) {
          Object.keys(pkg.devDependencies).forEach(dep => 
            this.stats.dependencies.add(dep));
        }
      } catch (e) {
        // Handle JSON parse error
      }
    }
    
    // Extract import statements from JS/TS files
    if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'].includes(ext)) {
      const importRegex = /import\s+(?:(?:{[^}]*}|\*\s+as\s+\w+|\w+)\s+from\s+)?['"]([^'"]+)['"]/g;
      const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
      
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        this.stats.imports.add(match[1]);
      }
      
      while ((match = requireRegex.exec(content)) !== null) {
        this.stats.imports.add(match[1]);
      }
    }
  }

  detectFileType(content, ext) {
    if (/router\.(get|post|put|delete|use)\(/.test(content)) return 'route';
    if (/mongoose\.model\(/.test(content)) return 'model';
    if (/res\.render\(/.test(content) || /\.ejs/.test(content)) return 'view';
    if (/\b(req|res|next)\b/.test(content)) return 'middleware';
    if (['.css', '.scss', '.less'].includes(ext)) return 'style';
    if (['.html'].includes(ext)) return 'markup';
    if (['.js'].includes(ext) && (content.includes('document.') || content.includes('window.'))) return 'client-script';
    return 'utility';
  }//processFile
  

  generateFileHash(content) {
    return createHash('md5').update(content).digest('hex');
  }

  processFile(filePath, basePath) {
    const relativePath = path.relative(basePath, filePath);
    const ext = path.extname(filePath).toLowerCase();
  
    try {
      const stats = fs.statSync(filePath);
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');
      const hash = this.generateFileHash(content);
  
      // Detect file type based on content
      const fileType = this.detectFileType(content, ext);
  
      // Update extension stats
      if (!this.stats.filesByExtension[ext]) {
        this.stats.filesByExtension[ext] = {
          count: 0,
          lines: 0,
          size: 0
        };
      }
      this.stats.filesByExtension[ext].count++;
      this.stats.filesByExtension[ext].lines += lines.length;
      this.stats.filesByExtension[ext].size += stats.size;
  
      // Update global stats
      this.stats.totalFiles++;
      this.stats.totalLines += lines.length;
      this.stats.totalSize += stats.size;
  
      // Track large files
      if (stats.size > 100 * 1024) {
        this.stats.largestFiles.push({
          file: relativePath,
          size: stats.size,
          lines: lines.length
        });
      }
  
      // Extract dependencies
      this.extractDependencies(content, filePath);
  
      // Handle large files
      if (lines.length > this.config.maxLinesPerFile) {
        this.output.push({
          file: relativePath,
          lines: lines.length,
          size: stats.size,
          preview: '[Skipped: File too large]',
          hash,
          extension: ext,
          fileType
        });
        return;
      }
  
      // Get preview lines
      const previewLines = lines
        .slice(0, this.config.maxPreviewLines)
        .map(line => this.sanitizeLine(line))
        .join('\n');
  
      this.output.push({
        file: relativePath,
        lines: lines.length,
        size: stats.size,
        preview: previewLines,
        hash,
        extension: ext,
        fileType,
        lastModified: stats.mtime
      });
  
    } catch (err) {
      this.output.push({
        file: relativePath,
        lines: 0,
        size: 0,
        preview: `[Error reading file: ${err.message}]`,
        extension: ext,
        fileType: 'unknown'
      });
    }
  }
  

  scanDirectory(dirPath, basePath = dirPath) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        if (!this.shouldSkipDirectory(entry.name)) {
          this.scanDirectory(fullPath, basePath);
        }
      } else if (this.shouldProcessFile(fullPath)) {
        this.processFile(fullPath, basePath);
      }
    }

    return {
      files: this.output,
      stats: this.stats
    };
  }

  generateMarkdown() {
    const sortedFiles = [...this.output].sort((a, b) => {
      // Sort by file extension first, then by path
      if (a.extension !== b.extension) {
        return a.extension.localeCompare(b.extension);
      }
      return a.file.localeCompare(b.file);
    });
  
    let output = `# Project Summary\n\n`;
    
    // Project Overview
    output += `## Project Overview\n\n`;
    output += `- **Total Files:** ${this.stats.totalFiles}\n`;
    output += `- **Total Lines:** ${this.stats.totalLines.toLocaleString()}\n`;
    output += `- **Total Size:** ${(this.stats.totalSize / (1024 * 1024)).toFixed(2)} MB\n\n`;
    
    // Files by Extension
    output += `## Files by Extension\n\n`;
    output += `| Extension | Count | Lines | Size |\n`;
    output += `|-----------|-------|-------|------|\n`;
    
    Object.entries(this.stats.filesByExtension)
      .sort((a, b) => b[1].count - a[1].count)
      .forEach(([ext, stats]) => {
        output += `| ${ext || '(none)'} | ${stats.count} | ${stats.lines.toLocaleString()} | ${(stats.size / 1024).toFixed(2)} KB |\n`;
      });
    
    output += `\n`;
    
    // Dependencies
    if (this.stats.dependencies.size > 0) {
      output += `## Dependencies\n\n`;
      [...this.stats.dependencies].sort().forEach(dep => {
        output += `- ${dep}\n`;
      });
      output += `\n`;
    }
    
    // Largest Files
    if (this.stats.largestFiles.length > 0) {
      output += `## Largest Files\n\n`;
      output += `| File | Size | Lines |\n`;
      output += `|------|------|-------|\n`;
      
      this.stats.largestFiles
        .sort((a, b) => b.size - a.size)
        .slice(0, 10)
        .forEach(file => {
          output += `| ${file.file} | ${(file.size / 1024).toFixed(2)} KB | ${file.lines} |\n`;
        });
      
      output += `\n`;
    }
    
    // Group files by fileType
    const grouped = {};
    sortedFiles.forEach(file => {
      const type = file.fileType || 'unknown';
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push(file);
    });
  
    // Define the order of file types
    const typeOrder = ['route', 'model', 'middleware', 'view', 'utility', 'unknown'];
    
    // File Details by Type
    output += `## File Details\n\n`;
    
    // Sort the types in the desired order
    const sortedTypes = Object.keys(grouped).sort((a, b) => {
      const indexA = typeOrder.indexOf(a);
      const indexB = typeOrder.indexOf(b);
      return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB);
    });
    
    for (const type of sortedTypes) {
      const files = grouped[type];
      output += `## ${type.charAt(0).toUpperCase() + type.slice(1)} Files\n\n`;
      
      files.forEach(file => {
        output += `### ${file.file}\n`;
        output += `**Lines:** ${file.lines} | **Size:** ${(file.size / 1024).toFixed(2)} KB`;
        
        if (file.lastModified) {
          output += ` | **Modified:** ${file.lastModified.toISOString().split('T')[0]}`;
        }
        
        output += `\n\n`;
        output += "```" + (file.extension?.substr(1) || '') + "\n" + file.preview + "\n```\n\n";
      });
    }
  
    return output;
  }
  

  generateJSON() {
    return JSON.stringify({
      files: this.output,
      stats: {
        ...this.stats,
        dependencies: [...this.stats.dependencies],
        imports: [...this.stats.imports]
      }
    }, null, 2);
  }

  generateHTML() {
    // Basic HTML report implementation
    const title = 'Project Analysis Report';
    let html = `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', sans-serif; line-height: 1.6; color: #333; max-width: 1200px; margin: 0 auto; padding: 20px; }
      h1 { color: #2c3e50; }
      h2 { color: #3498db; margin-top: 30px; }
      h3 { color: #2980b9; }
      h4 { color: #444; }
      pre { background: #f8f8f8; padding: 10px; border-radius: 4px; overflow: auto; }
      .stats { display: flex; gap: 20px; flex-wrap: wrap; }
      .stat-card { background: #f8f9fa; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); flex: 1; min-width: 200px; }
      table { width: 100%; border-collapse: collapse; margin: 20px 0; }
      th, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #ddd; }
      th { background-color: #f2f2f2; }
      .file-item { margin-bottom: 25px; }
      .file-path { font-family: monospace; font-weight: bold; }
      .file-info { font-size: 0.9em; color: #666; }
      .type-section { margin-top: 40px; }
    </style>
  </head>
  <body>
    <h1>${title}</h1>
    
    <h2>Project Overview</h2>
    <div class="stats">
      <div class="stat-card">
        <h3>Files</h3>
        <p>${this.stats.totalFiles.toLocaleString()}</p>
      </div>
      <div class="stat-card">
        <h3>Lines of Code</h3>
        <p>${this.stats.totalLines.toLocaleString()}</p>
      </div>
      <div class="stat-card">
        <h3>Total Size</h3>
        <p>${(this.stats.totalSize / (1024 * 1024)).toFixed(2)} MB</p>
      </div>
    </div>
    
    <h2>Files by Extension</h2>
    <table>
      <thead>
        <tr>
          <th>Extension</th>
          <th>Count</th>
          <th>Lines</th>
          <th>Size</th>
        </tr>
      </thead>
      <tbody>`;
    
    Object.entries(this.stats.filesByExtension)
      .sort((a, b) => b[1].count - a[1].count)
      .forEach(([ext, stats]) => {
        html += `
        <tr>
          <td>${ext || '(none)'}</td>
          <td>${stats.count}</td>
          <td>${stats.lines.toLocaleString()}</td>
          <td>${(stats.size / 1024).toFixed(2)} KB</td>
        </tr>`;
      });
    
    html += `
      </tbody>
    </table>`;
    
    // Dependencies section
    if (this.stats.dependencies.size > 0) {
      html += `
    <h2>Dependencies</h2>
    <ul>`;
      [...this.stats.dependencies].sort().forEach(dep => {
        html += `
      <li>${dep}</li>`;
      });
      html += `
    </ul>`;
    }
    
    // Largest files section
    if (this.stats.largestFiles.length > 0) {
      html += `
    <h2>Largest Files</h2>
    <table>
      <thead>
        <tr>
          <th>File</th>
          <th>Size</th>
          <th>Lines</th>
        </tr>
      </thead>
      <tbody>`;
      
      this.stats.largestFiles
        .sort((a, b) => b.size - a.size)
        .slice(0, 10)
        .forEach(file => {
          html += `
        <tr>
          <td>${file.file}</td>
          <td>${(file.size / 1024).toFixed(2)} KB</td>
          <td>${file.lines}</td>
        </tr>`;
        });
      
      html += `
      </tbody>
    </table>`;
    }
    
    // Group files by fileType
    const grouped = {};
    this.output.forEach(file => {
      const type = file.fileType || 'unknown';
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push(file);
    });
  
    // Define the order of file types
    const typeOrder = ['route', 'model', 'middleware', 'view', 'utility', 'unknown'];
    
    // Sort the types in the desired order
    const sortedTypes = Object.keys(grouped).sort((a, b) => {
      const indexA = typeOrder.indexOf(a);
      const indexB = typeOrder.indexOf(b);
      return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB);
    });
    
    // Add file details by type
    html += `
    <h2>File Details by Type</h2>`;
    
    for (const type of sortedTypes) {
      const files = grouped[type];
      html += `
    <div class="type-section">
      <h2>${type.charAt(0).toUpperCase() + type.slice(1)} Files</h2>`;
      
      files.forEach(file => {
        html += `
      <div class="file-item">
        <div class="file-path">${file.file}</div>
        <div class="file-info">Lines: ${file.lines} | Size: ${(file.size / 1024).toFixed(2)} KB`;
        
        if (file.lastModified) {
          html += ` | Modified: ${file.lastModified.toISOString().split('T')[0]}`;
        }
        
        html += `</div>
        <pre><code>${file.preview}</code></pre>
      </div>`;
      });
      
      html += `
    </div>`;
    }
    
    // End of HTML
    html += `
  </body>
  </html>`;
  
    return html;
  }

  writeReport(targetDir, format = 'markdown', outputFile = null) {
    if (!outputFile) {
      outputFile = format === 'json' ? 'project-summary.json' : 
                  format === 'html' ? 'project-summary.html' : 
                  'PROJECT_OVERVIEW_REPORT.md';
    }
    
    let content;
    if (format === 'json') {
      content = this.generateJSON();
    } else if (format === 'html') {
      content = this.generateHTML();
    } else {
      content = this.generateMarkdown();
    }
    
    fs.writeFileSync(path.join(targetDir, outputFile), content, 'utf-8');
    console.log(`✅ Project summary written to ${outputFile}`);
    
    return {
      outputFile,
      path: path.join(targetDir, outputFile),
      format
    };
  }
}

// Helper function for quick usage
export function writeProjectSummary(targetDir, options = {}) {
  const scanner = new GlobalAwareness(options.config || {});
  scanner.scanDirectory(targetDir);
  return scanner.writeReport(targetDir, options.format || 'markdown', options.outputFile);
}

// Example usage:
// writeProjectSummary('./my-project', { format: 'html' });

// Advanced usage:
// const scanner = new GlobalAwareness({ 
//   allowedExtensions: 'all',
//   excludeDirs: ['.git', 'node_modules', 'dist']
// });
// const results = scanner.scanDirectory('./my-project');  const fileType = this.detectFileType
// scanner.writeReport('./my-project', 'markdown', 'project-analysis.md');