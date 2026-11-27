# Kararlar

| Tarih | Karar | Neden |
|---|---|---|
| 2026-11-18 | Konu: AI kullanım/maliyet paneli | AI operatörü hedefiyle uyumlu; BrandCraft AI ile birleşecek |
| 2026-11-18 | Vite + React + TS + Tailwind v4 | Hızlı geliştirme, mevcut bilgiyle uyumlu; v4 ayarsız kurulum |
| 2026-11-18 | İş takibi: GitHub Projects (Jira değil) | Kodla aynı yerde, portföyde görünür, gh CLI ile AI entegrasyonu |
| 2026-11-19 | Kapsam: C (karma) — ortak kayıt biçimi; kaynaklar sırayla: mock → Claude Code yerel kayıtları → BrandCraft API çağrıları; kademe karşılaştırması ana özellik | Abonelik kullanımı sağlayıcılardan alınamıyor; veri olan yerden alınır. MCP sona bonus, gateway kararı Proje 2'de |
| 2026-11-19 | Fiyat kaynağı: LiteLLM açık fiyat dosyası + yerel yedek tablo | Sağlayıcılar fiyatı API ile vermiyor; elle tablo eskir. Dosyaya ulaşılamazsa yedek tablo kullanılır |
| 2026-11-19 | Maliyet kayıtta tutulmaz, token × güncel fiyat ile hesaplanır | Fiyat değişince geçmiş otomatik güncellenir; kademe karşılaştırması aynı hesabı kullanır |
| 2026-11-19 | Cevap süresi (latency) şimdilik yok | Amaç maliyet; Claude Code kayıtlarında süre yok; ham süre çıktı uzunluğuna bağlı ve gürültülü. Proje 2'de tokens/sec olarak dönebilir |
| 2026-11-19 | Mock veri tohumlu (seeded) rastgele | Her yenilemede aynı veri: grafikler sabit, testler tekrarlanabilir |
| 2026-11-24 | React Router declarative mod (`<BrowserRouter>`) | En sade kullanım; veri yüklemeyi 1.8 adımında TanStack Query yapacak, router loader gerekmiyor |
| 2026-11-24 | Fiyat B+: yedek tabloyla aç, canlı LiteLLM fiyatı geçerliyse değiştir | İnternet/dosya sorununda panel çalışır; fiyatın kaynağı ekranda yazar |
| 2026-11-24 | Önbelleğe yazma token'ı 5 dk / 1 saat olarak ayrı tutulur | Gerçek Claude Code verisinde bu alan olmadan maliyetin yaklaşık %39'u görünmüyordu |
| 2026-11-24 | Bilinmeyen fiyat/sonuç 0 sayılmaz, eksik önceki dönemle yüzde verilmez | Yanlış sayı göstermek, sayı göstermemekten kötü |
| 2026-11-24 | Vitest 1.9'dan 1.4'e çekildi | Hesapların tutarlılığı kabul kriteri; kanıtı test |
| 2026-11-27 | Gerçek veri aktarımı: tarayıcıda `.claude/projects` klasörü seçilir, ayrıştırma sayfa içinde (betik + JSON değil) | Sayfa yalnız seçilen klasörü görür; akış 6 → 3 adım. Önce tarayıcı izin veriyor mu diye deneme yapılır, olmazsa dosya yöntemine dönülür |
| 2026-11-27 | "Neden bu panel?" metni: sitede örnek veri ekranında 3 madde + README'de karşılaştırma tablosu | İtiraza ("yapay zekâya sorarım") görünür cevap; yalnız çalışan özellik yazılır |
| 2026-11-27 | Claude Code saklama süresi (`cleanupPeriodDays`) 30 günde bırakıldı | Panel veriyi biriktirir; gerekirse Claude bildirir, onaysız değiştirilmez |
