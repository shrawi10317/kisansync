export function formatTime(value) {
  return value ? new Date(value).toLocaleString('en-IN') : '-';
}
