export const fetchData = async (url: string) => {
  try {
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    console.error(`数据获取失败: ${url}`, error);
    return null;
  }
};
