import { useTheme } from '../context/ThemeContext';

// Colours for chart axes, grids and tooltips. Recharts takes plain colour strings,
// so they cannot be switched with CSS classes and must follow the active theme here.
export const useChartTheme = () => {
  const { isDarkMode } = useTheme();

  return isDarkMode
    ? {
        axis: 'rgba(255,255,255,0.5)',
        axisLine: 'rgba(255,255,255,0.3)',
        grid: 'rgba(255,255,255,0.05)',
        tooltipBg: '#111111',
        tooltipBgSoft: 'rgba(0,0,0,0.8)',
        tooltipBorder: 'rgba(255,255,255,0.1)',
        tooltipText: '#ffffff',
        cursor: 'rgba(255,255,255,0.05)',
        dotFill: '#111111',
        barNeutral: '#ffffff',
        legend: '#ffffff99',
      }
    : {
        axis: 'rgba(22,24,29,0.6)',
        axisLine: 'rgba(22,24,29,0.35)',
        grid: 'rgba(22,24,29,0.08)',
        tooltipBg: '#ffffff',
        tooltipBgSoft: 'rgba(255,255,255,0.95)',
        tooltipBorder: 'rgba(22,24,29,0.12)',
        tooltipText: '#16181d',
        cursor: 'rgba(22,24,29,0.05)',
        dotFill: '#ffffff',
        barNeutral: '#16181d',
        legend: 'rgba(22,24,29,0.7)',
      };
};
