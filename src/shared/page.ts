/** Uygulamadaki her sekme bir sayfa: görünürken animasyon döngüsü çalışır, gizliyken durur. */
export interface Page {
  show(): void;
  hide(): void;
}
