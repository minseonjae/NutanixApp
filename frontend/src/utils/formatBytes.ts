/**
 * Formats bytes into human-readable format (KB, MB, GB, TB)
 * @param bytes - Number of bytes
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted string with appropriate unit
 */
export function formatBytes(bytes: number | undefined | null, decimals: number = 2): string {
  if (bytes === undefined || bytes === null || bytes === 0) {
    return '0 B';
  }

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unitIndex = Math.min(i, sizes.length - 1);
  const value = bytes / Math.pow(k, unitIndex);
  
  return `${value.toFixed(decimals)} ${sizes[unitIndex]}`;
}
