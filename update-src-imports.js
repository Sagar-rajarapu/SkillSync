const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const readFileAsync = promisify(fs.readFile);
const writeFileAsync = promisify(fs.writeFile);

// Define the patterns to search for and replace
const imports = [
  // Auth context imports
  {
    pattern: /from ['"]\.\.\/context\/AuthContext['"]/g,
    replacement: 'from \'../src/contexts/AuthContext\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/context\/AuthContext['"]/g,
    replacement: 'from \'../../src/contexts/AuthContext\''
  },
  
  // ProtectedRoute imports
  {
    pattern: /from ['"]\.\.\/components\/ProtectedRoute['"]/g,
    replacement: 'from \'../src/components/ProtectedRoute\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/ProtectedRoute['"]/g,
    replacement: 'from \'../../src/components/ProtectedRoute\''
  },
  
  // RoleGuard imports
  {
    pattern: /from ['"]\.\.\/components\/RoleGuard['"]/g,
    replacement: 'from \'../src/components/RoleGuard\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/RoleGuard['"]/g,
    replacement: 'from \'../../src/components/RoleGuard\''
  },
  {
    pattern: /from ['"]\.\.\/RoleGuard['"]/g,
    replacement: 'from \'../../src/components/RoleGuard\''
  },
  
  // Layout imports
  {
    pattern: /from ['"]\.\.\/components\/layouts\/MainLayout['"]/g,
    replacement: 'from \'../src/layout/MainLayout\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/layouts\/MainLayout['"]/g,
    replacement: 'from \'../../src/layout/MainLayout\''
  },
  {
    pattern: /from ['"]\.\.\/components\/layouts\/AdminLayout['"]/g,
    replacement: 'from \'../src/layout/DashboardLayout\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/layouts\/AdminLayout['"]/g,
    replacement: 'from \'../../src/layout/DashboardLayout\''
  },
  {
    pattern: /from ['"]\.\.\/components\/layouts\/RecruiterLayout['"]/g,
    replacement: 'from \'../src/layout/DashboardLayout\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/layouts\/RecruiterLayout['"]/g,
    replacement: 'from \'../../src/layout/DashboardLayout\''
  },
  {
    pattern: /from ['"]\.\.\/components\/layouts\/CandidateLayout['"]/g,
    replacement: 'from \'../src/layout/DashboardLayout\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/layouts\/CandidateLayout['"]/g,
    replacement: 'from \'../../src/layout/DashboardLayout\''
  },
  
  // Navigation components
  {
    pattern: /from ['"]\.\.\/components\/Navbar['"]/g,
    replacement: 'from \'../src/layout/Navbar\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/Navbar['"]/g,
    replacement: 'from \'../../src/layout/Navbar\''
  },
  {
    pattern: /from ['"]\.\.\/components\/NavbarFixed['"]/g,
    replacement: 'from \'../src/layout/Navbar\''
  },
  {
    pattern: /from ['"]\.\.\/\.\.\/components\/NavbarFixed['"]/g,
    replacement: 'from \'../../src/layout/Navbar\''
  }
];

// Define paths to exclude (like backup files or temporary files)
const excludePaths = [
  '.next',
  'node_modules',
  '.git',
  'temp',
  '.bak',
  '.new'
];

// Function to check if a path should be excluded
const shouldExclude = (filePath) => {
  return excludePaths.some(excludePath => filePath.includes(excludePath));
};

// Function to process each file
async function processFile(filePath) {
  try {
    // Skip files we want to exclude
    if (shouldExclude(filePath)) {
      return false;
    }

    // Only process TypeScript/JavaScript files
    if (!filePath.match(/\.(js|jsx|ts|tsx)$/)) {
      return false;
    }

    const content = await readFileAsync(filePath, 'utf8');
    let updatedContent = content;
    let hasChanges = false;

    // Check each pattern and apply replacements
    imports.forEach(({ pattern, replacement }) => {
      // Test if pattern exists
      if (pattern.test(updatedContent)) {
        // Reset the RegExp lastIndex
        pattern.lastIndex = 0;
        
        // Replace the pattern
        updatedContent = updatedContent.replace(pattern, replacement);
        hasChanges = true;
      }
    });

    // Write back to the file if changes were made
    if (hasChanges) {
      console.log(`Processing: ${filePath}`);
      await writeFileAsync(filePath, updatedContent, 'utf8');
      console.log(`Updated: ${filePath}`);
      return true;
    }
    
    return false;
  } catch (err) {
    console.error(`Error processing file ${filePath}:`, err);
    return false;
  }
}

// Function to walk through a directory recursively
async function walkDirectory(dir) {
  const files = fs.readdirSync(dir);
  let updatedCount = 0;

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      // Skip directories we want to exclude
      if (shouldExclude(filePath)) continue;
      
      // Recursively process subdirectories
      updatedCount += await walkDirectory(filePath);
    } else {
      // Process each file
      const updated = await processFile(filePath);
      if (updated) updatedCount++;
    }
  }
  
  return updatedCount;
}

// Main function to start the process
async function updateImports() {
  console.log('Starting to update src imports...');
  
  // Start from the frontend directory
  const frontendDir = path.join(__dirname, 'frontend');
  const updatedCount = await walkDirectory(frontendDir);
  
  console.log(`Completed! Updated ${updatedCount} files.`);
}

// Run the update function
updateImports().catch(console.error); 