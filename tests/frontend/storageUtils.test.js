/**
 * @jest-environment jsdom
 */

import {
  getList,
  storeItemInList,
  storeList,
} from "../../app/src/frontend/js/services/localStorageUtils";

function getTestArray() {
  const item1 = { prop1: "boop", prop2: "beep" };
  const item2 = { prop1: "boop", prop2: "beep" };
  const array = [item1, item2];

  return array;
}

describe("local storage tests", () => {
  test("puts array in locale storage, can be retrieved", () => {
    localStorage.clear();
    const array = getTestArray();
    const arrayKey = "testArray";

    storeList(arrayKey, array);

    const retrieved = localStorage.getItem(arrayKey);

    expect(retrieved).toMatchSnapshot();
  });

  test("gets array from storage", () => {
    localStorage.clear();
    const array = getTestArray();
    const arrayKey = "testArray";

    const rawArr = JSON.stringify(array);

    localStorage.setItem(arrayKey, rawArr);

    const retrieved = getList(arrayKey);

    expect(retrieved).toMatchSnapshot();
  });

  test("has list in storage, adds item to storage, retrieved array contains new item", () => {
    localStorage.clear();
    const array = getTestArray();
    const testKey = "testArray";
    storeList(testKey, array);
    const newItem = { prop1: "boop", prop2: "beep" };

    storeItemInList(testKey, newItem);

    array.push(newItem);

    const retrieved = getList(testKey);

    expect(retrieved).toEqual(array);
  });
});
