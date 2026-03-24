const fs = require('fs');
let content = fs.readFileSync('src/database/database.service.ts', 'utf8');

// Replace all occurrences in the updateChannel function
// Find the updateChannel function and fix the SQL parameter placeholders
content = content.replace(
  /async updateChannel\([\s\S]*?WHERE id = \$\{paramIndex\} RETURNING/,
  (match) => {
    return match
      .replace(/name = \$\{paramIndex\+\+\}/g, 'name = $${paramIndex++}')
      .replace(/config = \$\{paramIndex\+\+\}/g, 'config = $${paramIndex++}')
      .replace(/enabled = \$\{paramIndex\+\+\}/g, 'enabled = $${paramIndex++}')
      .replace(/WHERE id = \$\{paramIndex\}/g, 'WHERE id = $${paramIndex}');
  }
);

fs.writeFileSync('src/database/database.service.ts', content);
console.log('Fixed!');
