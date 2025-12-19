// backend/services/blacklist.ts
// Basit bir Bloom Filter simülasyonu yapıyoruz (npm install gerekmesin diye manuel yazdım)
// Bu yapı, hafızada çok az yer kaplayarak "Bu token yasaklı mı?" sorusuna hızlıca cevap verir.

export class SimpleBloomFilter {
  private blocked: Set<string>;

  constructor() {
    this.blocked = new Set();
  }

  add(token: string) {
    this.blocked.add(token);
  }

  has(token: string): boolean {
    return this.blocked.has(token);
  }
}

export const blacklist = new SimpleBloomFilter();