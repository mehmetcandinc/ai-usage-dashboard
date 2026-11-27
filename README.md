# AI Usage Dashboard

LLM API kullanımını (istek, token, maliyet, model, hata) izleyen dashboard.

> Geliştirme sürüyor. İlerleme: [GitHub Projects panosu](https://github.com/users/mehmetcandinc/projects/1)

## Çalıştırma
```bash
npm install
npm run dev
```

## Kendi Claude Code kullanımını görmek
1. Paneli aç, **Genel Bakış**'ta "Klasörü seç" düğmesine bas.
2. `C:\Users\<adın>\.claude\projects` (Mac/Linux: `~/.claude/projects`) klasörünü seç.
3. Tarayıcı izin isterse onayla. Chrome/Edge klasörü hatırlar; sonraki seferde "Yenile" yeterli.

**Gizlilik:** Kayıt dosyaları tarayıcının içinde okunur. Yalnız token sayıları, model, tarih ve çağrı kimliği alınır; sohbet metni, klasör yolu ve dal adı alınmaz (testle denetlenir). Veri yalnız bu tarayıcıda (IndexedDB) saklanır. Derlenmiş sürümde İçerik Güvenlik Politikası (CSP) sayfanın yalnız kendi sitesine ve fiyat dosyasına bağlanmasına izin verir.

### Neden bu panel?
| | Yapay zekâya sormak | [ccusage](https://github.com/ryoppippi/ccusage) (komut satırı) | Bu panel |
|---|---|---|---|
| Sayılar nereden? | Tahmin; kayıtlarını görmez | Yerel kayıtlardan sayar | Yerel kayıtlardan sayar, tekrar eden satırı bir kez sayar |
| Kurulum | Yok | Node.js + komut | Yok, tarayıcıda |
| 30 günden eski veri | Yok | Claude Code sildiyse yok | Her aktarım birikir, silinmez |
| Görünüm | Metin | Terminal tablosu | Kartlar, önceki 30 günle karşılaştırma |

**Doğrulama (2026-11-27):** 72 kayıt dosyası, 1.222 benzersiz çağrı. Panelin toplamı (1.222 çağrı, 140,5 milyon token, $83,11) uygulamanın kodunu kullanmayan ayrı bir Node betiğinin hesabıyla birebir aynı çıktı. Kullanıcı denemesi: ilk aktarım sorunsuz (süre ölçülmedi), "Yenile" ile tekrar aktarım 1 saniyenin altında.
