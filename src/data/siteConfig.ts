// Sitenizin genel bilgilerini, iletişim kanallarını ve metinlerini buradan kolayca güncelleyebilirsiniz.
export const siteConfig = {
  brandName: 'Kömür & İlmek',
  tagline: 'Karakalem Çalışmalar & El İşi Örme Çantalar',
  heroTitle: 'Kâğıtta Gölge, İlmekte Emek',
  heroDescription:
    'Her çizgide ışığın ve gölgenin izini süren karakalem çalışmalar; her ilmekte sabırla örülen özgün el işi çantalar.',
  artistName: 'Atölye Sahibi',
  aboutTitle: 'İki Farklı Zanaat, Tek Bir Atölye Ruhu',
  aboutParagraphs: [
    'Çizim masamda kömür ve grafitin kâğıtla buluştuğu sessiz anlar, günün başka bir saatinde yerini tığ ve doğal iplerin ritmine bırakıyor.',
    'Bu sayfada hem sürekli güncellenen karakalem arşivimi inceleyebilir hem de tamamen el örmesi olarak hazırladığım çanta koleksiyonuma göz atabilirsiniz. Dilerseniz özel portre çizimi veya size özel renklerde çanta siparişi için doğrudan ulaşabilirsiniz.',
  ],
  // İletişim bilgilerinizi kendi bilgilerinizle değiştirin:
  whatsappNumber: '905550000000', // Başında + olmadan ülke koduyla (örn: 905321234567)
  instagramHandle: 'komurveilmek',
  email: 'atolye@komurveilmek.com',
  location: 'İstanbul, Türkiye',
}

export function buildWhatsAppLink(message: string): string {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`
}
