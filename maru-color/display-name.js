window.maruDisplayName = (id, fallback) => {
  const value = window.MaruProductNames?.[id];
  return typeof value === 'string' && value.trim() && value.length <= 100 && !/[<>&"']/.test(value) ? value : fallback;
};
