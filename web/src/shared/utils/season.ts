/** 15 November to 6 January: when the homepage links the Christmas stories page. */
export const isChristmasSeason = (date: Date): boolean => {
  const month = date.getMonth(); // 0 = January
  const day = date.getDate();
  return (month === 10 && day >= 15) || month === 11 || (month === 0 && day <= 6);
};
