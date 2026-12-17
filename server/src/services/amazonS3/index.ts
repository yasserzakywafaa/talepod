import { createS3Storage, type S3Storage } from "@yasserzakywafaa/server-core";

import CONFIG from "../../config";
import fs from "fs";
import { readTalepodS3Config, relativeKey } from "./paths";

let storage: S3Storage | undefined;
const getStorage = (): S3Storage => (storage ??= createS3Storage(readTalepodS3Config()));

interface UploadOptions {
  /** MIME type for the S3 object. Defaults to audio/mp3 (back-compat). */
  contentType?: string;
  /** S3 key prefix (folder). Defaults to the text-to-speech audio path. */
  keyPrefix?: string;
}

const uploadFileToS3 = async (
  fileName: string,
  filePath: string,
  options?: UploadOptions
): Promise<string> => {
  try {
    const s3 = getStorage();
    const { url } = await s3.upload({
      key: relativeKey(options?.keyPrefix ?? CONFIG.SERVER_TEXT_TO_SPEECH_PATH, fileName, s3.keyPrefix),
      body: fs.readFileSync(filePath),
      contentType: options?.contentType ?? "audio/mp3",
    });
    return url;
  } catch (error) {
    throw new Error("❌ Failed to upload file to AmazonS3!", {
      cause: error,
    });
  }
};

/** Deletes the object behind a URL on the current bucket; other URLs are ignored. */
const deleteObjectByUrl = async (url: string): Promise<void> => {
  try {
    await getStorage().deleteObjectByUrl(url);
  } catch (error) {
    console.error("❌ Failed to delete S3 object:", { url, error });
  }
};

export { uploadFileToS3, deleteObjectByUrl };
