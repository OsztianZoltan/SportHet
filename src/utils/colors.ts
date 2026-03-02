const colorPalette = ["#28a745", "#fd7e14", "#6f42c1", "#e83e8c", "#007bff", "#dc3545", "#17a2b8", "#20c997", "#d63384", "#6610f2", "#8540f5", "#3d8bfd"];

export function getSportColor(sportName: string): string {
  if (!sportName) return "#6c757d"; 
  let hash = 0;
  for (let i = 0; i < sportName.length; i++) { 
    hash = sportName.charCodeAt(i) + ((hash << 5) - hash); 
  }
  const index = Math.abs(hash) % colorPalette.length;
  return colorPalette[index];
}
