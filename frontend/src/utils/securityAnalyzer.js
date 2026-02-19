/**
 * Security Analysis Engine
 * Analyzes uploaded files for potential security risks and vulnerabilities.
 * Produces a risk score (0-100%) with detailed findings.
 */

// ── Dangerous file extensions by category ──
const DANGEROUS_EXTENSIONS = {
  critical: ['.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.pif', '.vbs', '.vbe', '.js', '.jse', '.ws', '.wsf', '.wsc', '.wsh', '.ps1', '.psm1'],
  high: ['.dll', '.sys', '.drv', '.cpl', '.inf', '.reg', '.hta', '.sh', '.bash', '.csh', '.ksh'],
  medium: ['.doc', '.docm', '.xls', '.xlsm', '.ppt', '.pptm', '.mdb', '.accdb', '.jar', '.class', '.py', '.rb', '.pl'],
  low: ['.pdf', '.zip', '.rar', '.7z', '.tar', '.gz', '.iso', '.img'],
};

// ── Suspicious byte signatures (magic bytes) ──
const SUSPICIOUS_SIGNATURES = [
  { name: 'Windows Executable (PE)', bytes: [0x4D, 0x5A], risk: 40 },
  { name: 'ELF Binary (Linux)', bytes: [0x7F, 0x45, 0x4C, 0x46], risk: 35 },
  { name: 'Java Class File', bytes: [0xCA, 0xFE, 0xBA, 0xBE], risk: 25 },
  { name: 'RAR Archive', bytes: [0x52, 0x61, 0x72, 0x21], risk: 10 },
  { name: 'ZIP/Office Archive', bytes: [0x50, 0x4B, 0x03, 0x04], risk: 5 },
  { name: 'Mach-O Binary (macOS)', bytes: [0xFE, 0xED, 0xFA, 0xCE], risk: 35 },
];

// ── Suspicious text content patterns ──
const SUSPICIOUS_PATTERNS = [
  { pattern: /eval\s*\(/gi, name: 'eval() usage', risk: 15 },
  { pattern: /exec\s*\(/gi, name: 'exec() call', risk: 15 },
  { pattern: /system\s*\(/gi, name: 'system() call', risk: 20 },
  { pattern: /subprocess/gi, name: 'subprocess module', risk: 15 },
  { pattern: /os\.system|os\.popen/gi, name: 'OS command execution', risk: 20 },
  { pattern: /powershell|cmd\.exe|\/bin\/sh|\/bin\/bash/gi, name: 'Shell invocation', risk: 25 },
  { pattern: /base64_decode|atob\s*\(/gi, name: 'Base64 decoding', risk: 10 },
  { pattern: /document\.cookie/gi, name: 'Cookie access', risk: 15 },
  { pattern: /XMLHttpRequest|fetch\s*\(/gi, name: 'Network request', risk: 8 },
  { pattern: /localStorage|sessionStorage/gi, name: 'Storage access', risk: 5 },
  { pattern: /<script[\s>]/gi, name: 'Embedded script tag', risk: 20 },
  { pattern: /on(error|load|click|mouseover)\s*=/gi, name: 'Inline event handler', risk: 12 },
  { pattern: /iframe\s/gi, name: 'Iframe usage', risk: 10 },
  { pattern: /password|passwd|pwd|secret|token|api_key|apikey|private_key/gi, name: 'Sensitive data keywords', risk: 12 },
  { pattern: /rm\s+-rf|del\s+\/f|format\s+c:/gi, name: 'Destructive commands', risk: 30 },
  { pattern: /wget\s|curl\s.*\|/gi, name: 'Remote download + pipe', risk: 20 },
  { pattern: /DROP\s+TABLE|DELETE\s+FROM|TRUNCATE/gi, name: 'SQL destructive commands', risk: 18 },
  { pattern: /UNION\s+SELECT|OR\s+1\s*=\s*1|'\s*OR\s*'/gi, name: 'SQL injection pattern', risk: 22 },
  { pattern: /chmod\s+777|chmod\s+\+x/gi, name: 'Permission escalation', risk: 15 },
  { pattern: /ssh-rsa|BEGIN\s+(RSA\s+)?PRIVATE\s+KEY/gi, name: 'Private key content', risk: 25 },
  { pattern: /crypto\.createCipher|AES|DES|Blowfish/gi, name: 'Encryption usage', risk: 5 },
  { pattern: /\.onion|tor2web|darknet/gi, name: 'Dark web references', risk: 15 },
];

/**
 * Read the first N bytes of a file for signature analysis
 */
const readFileBytes = (file, numBytes = 512) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    const blob = file.slice(0, numBytes);
    reader.onload = (e) => resolve(new Uint8Array(e.target.result));
    reader.onerror = () => resolve(new Uint8Array());
    reader.readAsArrayBuffer(blob);
  });
};

/**
 * Read file as text for pattern analysis
 */
const readFileText = (file, maxBytes = 1024 * 512) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    const blob = file.slice(0, maxBytes);
    reader.onload = (e) => resolve(e.target.result || '');
    reader.onerror = () => resolve('');
    reader.readAsText(blob);
  });
};

/**
 * Calculate entropy of data (high entropy may indicate encrypted/packed content)
 */
const calculateEntropy = (data) => {
  if (!data || data.length === 0) return 0;
  const freq = {};
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    freq[byte] = (freq[byte] || 0) + 1;
  }
  let entropy = 0;
  const len = data.length;
  for (const count of Object.values(freq)) {
    const p = count / len;
    if (p > 0) entropy -= p * Math.log2(p);
  }
  return entropy;
};

/**
 * Main security analysis function
 * @param {File} file - File object to analyze
 * @returns {Promise<SecurityReport>}
 */
export const analyzeFileSecurity = async (file) => {
  const findings = [];
  let totalRisk = 0;

  // ── 1. File Extension Analysis ──
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  const fileName = file.name.toLowerCase();

  if (DANGEROUS_EXTENSIONS.critical.includes(ext)) {
    findings.push({ category: 'File Type', severity: 'critical', message: `Critical: "${ext}" is a highly dangerous executable format`, risk: 35 });
    totalRisk += 35;
  } else if (DANGEROUS_EXTENSIONS.high.includes(ext)) {
    findings.push({ category: 'File Type', severity: 'high', message: `High Risk: "${ext}" is a system-level file format`, risk: 25 });
    totalRisk += 25;
  } else if (DANGEROUS_EXTENSIONS.medium.includes(ext)) {
    findings.push({ category: 'File Type', severity: 'medium', message: `Medium Risk: "${ext}" may contain macros or executable code`, risk: 15 });
    totalRisk += 15;
  } else if (DANGEROUS_EXTENSIONS.low.includes(ext)) {
    findings.push({ category: 'File Type', severity: 'low', message: `Low Risk: "${ext}" is an archive/document format`, risk: 5 });
    totalRisk += 5;
  } else {
    findings.push({ category: 'File Type', severity: 'info', message: `"${ext}" is not a commonly dangerous file type`, risk: 0 });
  }

  // ── 2. Double extension check ──
  const parts = file.name.split('.');
  if (parts.length > 2) {
    const secondExt = '.' + parts[parts.length - 2].toLowerCase();
    if ([...DANGEROUS_EXTENSIONS.critical, ...DANGEROUS_EXTENSIONS.high].includes('.' + parts[parts.length - 1].toLowerCase())) {
      findings.push({ category: 'File Name', severity: 'high', message: `Suspicious double extension detected: "${secondExt}.${parts[parts.length - 1]}"`, risk: 20 });
      totalRisk += 20;
    }
  }

  // ── 3. File Size Analysis ──
  const sizeMB = file.size / (1024 * 1024);
  if (file.size === 0) {
    findings.push({ category: 'File Size', severity: 'medium', message: 'File is empty (0 bytes) - could be a placeholder for attack', risk: 10 });
    totalRisk += 10;
  } else if (sizeMB > 100) {
    findings.push({ category: 'File Size', severity: 'medium', message: `Large file (${sizeMB.toFixed(1)} MB) - could contain hidden payloads`, risk: 8 });
    totalRisk += 8;
  } else {
    findings.push({ category: 'File Size', severity: 'info', message: `File size: ${sizeMB < 1 ? (file.size / 1024).toFixed(1) + ' KB' : sizeMB.toFixed(1) + ' MB'}`, risk: 0 });
  }

  // ── 4. MIME Type Mismatch ──
  if (file.type) {
    const isExecutableMime = file.type.includes('executable') || file.type.includes('x-msdownload') || file.type.includes('x-msdos');
    if (isExecutableMime) {
      findings.push({ category: 'MIME Type', severity: 'high', message: `Executable MIME type detected: ${file.type}`, risk: 20 });
      totalRisk += 20;
    }
    // Check MIME vs extension mismatch
    const mimeExt = file.type.split('/').pop();
    if (ext === '.pdf' && !file.type.includes('pdf')) {
      findings.push({ category: 'MIME Mismatch', severity: 'high', message: `File claims to be PDF but MIME type is: ${file.type}`, risk: 20 });
      totalRisk += 20;
    }
  } else {
    findings.push({ category: 'MIME Type', severity: 'low', message: 'No MIME type detected - file type cannot be verified', risk: 5 });
    totalRisk += 5;
  }

  // ── 5. Binary Signature Analysis ──
  const fileBytes = await readFileBytes(file);
  for (const sig of SUSPICIOUS_SIGNATURES) {
    let match = true;
    for (let i = 0; i < sig.bytes.length; i++) {
      if (fileBytes[i] !== sig.bytes[i]) {
        match = false;
        break;
      }
    }
    if (match) {
      findings.push({ category: 'Binary Signature', severity: sig.risk > 20 ? 'high' : 'medium', message: `Detected binary signature: ${sig.name}`, risk: sig.risk });
      totalRisk += sig.risk;
    }
  }

  // ── 6. Entropy Analysis ──
  const entropy = calculateEntropy(fileBytes);
  if (entropy > 7.5) {
    findings.push({ category: 'Entropy', severity: 'high', message: `Very high entropy (${entropy.toFixed(2)}/8.0) - file may be encrypted or packed`, risk: 15 });
    totalRisk += 15;
  } else if (entropy > 6.5) {
    findings.push({ category: 'Entropy', severity: 'medium', message: `High entropy (${entropy.toFixed(2)}/8.0) - compressed or encoded content`, risk: 5 });
    totalRisk += 5;
  } else {
    findings.push({ category: 'Entropy', severity: 'info', message: `Entropy: ${entropy.toFixed(2)}/8.0 (normal range)`, risk: 0 });
  }

  // ── 7. Text Content Pattern Analysis ──
  const isTextFile = file.type.startsWith('text/') || 
    ['.txt', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', '.jsx', '.tsx', '.py', '.rb', '.php', '.java', '.c', '.cpp', '.h', '.sh', '.bash', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.env', '.md', '.sql', '.log'].includes(ext);

  if (isTextFile || file.size < 1024 * 1024) {
    const textContent = await readFileText(file);
    if (textContent) {
      for (const patternDef of SUSPICIOUS_PATTERNS) {
        const matches = textContent.match(patternDef.pattern);
        if (matches) {
          findings.push({
            category: 'Content Analysis',
            severity: patternDef.risk > 15 ? 'high' : patternDef.risk > 8 ? 'medium' : 'low',
            message: `Found ${patternDef.name} (${matches.length} occurrence${matches.length > 1 ? 's' : ''})`,
            risk: Math.min(patternDef.risk * Math.min(matches.length, 3), 30),
          });
          totalRisk += Math.min(patternDef.risk * Math.min(matches.length, 3), 30);
        }
      }
    }
  }

  // ── 8. Suspicious filename patterns ──
  if (/^\./.test(file.name)) {
    findings.push({ category: 'File Name', severity: 'medium', message: 'Hidden file (starts with dot)', risk: 8 });
    totalRisk += 8;
  }
  if (/\s{2,}/.test(file.name) || /\u200b|\u200c|\u200d|\ufeff/.test(file.name)) {
    findings.push({ category: 'File Name', severity: 'high', message: 'File name contains suspicious whitespace or zero-width characters', risk: 15 });
    totalRisk += 15;
  }

  // Cap risk at 100
  const riskPercentage = Math.min(totalRisk, 100);

  // Determine overall risk level
  let riskLevel;
  if (riskPercentage >= 70) riskLevel = 'critical';
  else if (riskPercentage >= 40) riskLevel = 'high';
  else if (riskPercentage >= 20) riskLevel = 'medium';
  else if (riskPercentage >= 5) riskLevel = 'low';
  else riskLevel = 'safe';

  return {
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type || 'unknown',
    riskPercentage,
    riskLevel,
    entropy: entropy.toFixed(2),
    findings: findings.sort((a, b) => b.risk - a.risk),
    analyzedAt: new Date().toISOString(),
    summary: generateSummary(riskPercentage, riskLevel, findings),
  };
};

/**
 * Generate a human-readable summary
 */
const generateSummary = (riskPercentage, riskLevel, findings) => {
  const criticalCount = findings.filter(f => f.severity === 'critical').length;
  const highCount = findings.filter(f => f.severity === 'high').length;

  if (riskLevel === 'safe') return 'This file appears to be safe. No significant security threats were detected.';
  if (riskLevel === 'low') return 'This file has minimal security concerns. Minor issues were found but pose low risk.';
  if (riskLevel === 'medium') return `This file has moderate security concerns. ${highCount} high-risk and ${criticalCount} critical issues found. Review recommended.`;
  if (riskLevel === 'high') return `WARNING: This file shows significant security risks. ${highCount + criticalCount} serious issues detected. Careful review required before use.`;
  return `DANGER: This file is highly suspicious with ${riskPercentage}% risk score. ${criticalCount} critical issues found. Do NOT execute this file without thorough inspection.`;
};

export default analyzeFileSecurity;
