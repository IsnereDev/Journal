export type NoteImageView = {
  readonly id: string;
  readonly width: number;
  readonly height: number;
};

export type NoteItemView = {
  readonly id: string;
  readonly text: string;
  readonly completed: boolean;
};

export type NoteView = {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly items: readonly NoteItemView[];
  readonly images: readonly NoteImageView[];
};

export function imageUrl(imageId: string): string {
  return `/api/notas/imagenes/${imageId}`;
}
