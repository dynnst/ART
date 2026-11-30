import type { Artwork } from '../types'

// Yeni karakalem çalışması eklemek için:
// 1. Görseli public/images/ klasörüne koyun.
// 2. Aşağıdaki listeye yeni bir obje ekleyin.
export const artworks: Artwork[] = [
  {
    id: 'art-1',
    title: 'Sessiz Bakış',
    category: 'Portre',
    year: '2026',
    dimensions: '35 × 50 cm',
    medium: 'Sıkıştırılmış kömür ve 2B–8B grafit kalem',
    paper: '300 gr Fabriano pamuklu resim kâğıdı',
    image: '/images/drawing-portrait.jpg',
    story:
      'Yüzdeki tek yan ışık kaynağının oluşturduğu derin gölgeleri ve yumuşak geçişleri yakalamaya odaklandığım bir portre çalışması.',
    availableForCommission: true,
  },
  {
    id: 'art-2',
    title: 'Toprak Testi ve Zeytin Dalı',
    category: 'Natürmort & Doğa',
    year: '2026',
    dimensions: '30 × 40 cm',
    medium: 'Doğal söğüt kömürü ve hamur silgi',
    paper: '250 gr dokulu krem eskiz kâğıdı',
    image: '/images/drawing-stilllife.jpg',
    story:
      'Sabah ışığının seramik yüzeydeki mat yansımalarını ve kuru yaprakların kırılgan dokusunu inceleyen natürmort.',
    availableForCommission: false,
  },
  {
    id: 'art-3',
    title: 'Taş Sokak ve Selviler',
    category: 'Eskiz',
    year: '2025',
    dimensions: '21 × 29.7 cm',
    medium: 'Füzen kömür kalem',
    paper: '180 gr sıcak tonlu eskiz defteri',
    image: '/images/drawing-sketch.jpg',
    story:
      'Kıyı kasabasındaki eski taş evlerin hızlı ve serbest el hareketleriyle yakalanmış açık hava eskizi.',
    availableForCommission: true,
  },
]
