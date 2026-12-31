import "core-js/full/array/from-async";

import { HTTPClient } from "koajax";
import { githubClient, RepositoryModel } from "mobx-github";

import { API_Host, GITHUB_TOKEN } from "./configuration";

export const loadImage = (path: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new globalThis.Image();

    image.onload = () => resolve(image);
    image.onerror = reject;

    image.src = path;
  });

export const ownClient = new HTTPClient({
  baseURI: `${API_Host}/api/`,
  responseType: "json",
});

githubClient.use(({ request }, next) => {
  request.headers = {
    "User-Agent": "ViNext-Bootstrap",
    ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
    ...request.headers,
  };
  return next();
});

export const repositoryStore = new RepositoryModel("idea2app");

type UploadedFile = Record<"originalname" | "filename" | "location", string>;
/**
 * @see {@link https://fakeapi.platzi.com/en/rest/files/}
 */
export async function upload(file: Blob) {
  const form = new FormData();
  form.append("file", file);

  const { body } = await ownClient.post<UploadedFile>(
    "https://api.escuelajs.co/api/v1/files/upload",
    form,
  );
  return body!.location;
}
