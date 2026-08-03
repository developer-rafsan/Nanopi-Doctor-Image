declare module "piexifjs" {
  interface ExifObject {
    "0th"?: Record<string, number | string>;
    Exif?: Record<string, number | string>;
    GPS?: Record<string, number | string>;
    Interop?: Record<string, number | string>;
    thumbnail?: string;
  }

  export const Tags: {
    "0th"?: Record<number, string>;
    Exif?: Record<number, string>;
    GPS?: Record<number, string>;
  };

  export function load(data: string): ExifObject;
  export function dump(obj: ExifObject): string;
  export function insert(exif: string, jpegData: string): string;
  export function remove(jpegData: string): string;
}
