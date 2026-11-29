export const formatDate = (iso: string): string => {
  const [year = "", month = "", day = ""] = iso.split("-");
  return `${day}/${month}/${year}`;
};
