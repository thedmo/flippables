import { randomUUID } from "node:crypto";

export class Article {
  _id = "";
  _userId = "";
  _name = "";
  _description = "";
  _imagePaths = [];
  _initialPrice = 0;
  _instantBuyPrice = 0;
  _sellingPrice = 0;
  _status = "available";

  get description() {
    return this._description;
  }

  set description(value) {
    this._description = value;
  }

  get name() {
    return this._name;
  }

  set name(value) {
    this._name = value;
  }

  constructor(name, id, userId, imagePaths = []) {
    this.name = name;
    this._id = id ?? randomUUID();
    this._userId = userId;
    this._imagePaths = Array.isArray(imagePaths) ? imagePaths : [];
  }

  toJson() {
    return JSON.stringify(this);
  }
}
