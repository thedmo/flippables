import { randomUUID } from "node:crypto";

export class User {
  /**
   *
   * @param {the name of the user}  name
   * @param {the password used for this user (encrypted)} password
   */
  constructor(name, password, role, id = null, refreshToken = null) {
    this.id = id ?? randomUUID();
    this.username = name;
    this.password = password;
    this.role = role;
    this.refreshToken = refreshToken;
  }
}
