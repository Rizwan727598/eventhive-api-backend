import AppError from "./AppError.js";

const parseId = (id: string | undefined): number => {
  if (!id || !/^[1-9]\d*$/.test(id)) {
    throw new AppError(400, "Invalid id");
  }

  return Number(id);
};

export default parseId;
