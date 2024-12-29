export const localFileToURL = async (data) =>
  new Promise<string | ArrayBuffer>((resolve, reject) => {
    const file = new FileReader();
    file.readAsDataURL(data);
    file.onload = () => {
      resolve(file.result);
    };

    file.onerror = (e) => {
      reject(e);
    };
  });
