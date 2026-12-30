// Light or dark, remembered on this device. Runs before the page is drawn, so the colours do not flash.
const read = () => {
  try {
    return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const applyTheme = (theme) => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#705227' : '#ffdda9');
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Private browsing can block saving. The choice still works until the page closes.
  }
};

export const currentTheme = read;

applyTheme(read());
