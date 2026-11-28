export const getLogbookFileName = (plate: string): string =>
  `guantera-${plate.replace(/ /g, "")}.pdf`;
