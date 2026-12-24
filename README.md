# Liquid Glass Lab

iOS 음악 앱의 **리퀴드 글래스(Liquid Glass)** 를 화면에서 재고, 그 값으로 웹 컴포넌트를 만들어 실제로 움직이는 앱에 넣은 학습용 사이트입니다. HTML, CSS, SVG, 자바스크립트만 씁니다.

| 페이지 | 파일 | 내용 |
| --- | --- | --- |
| 개요 | `index.html` | 3D 아이폰 위에서 돌아가는 음악 앱을 스크롤로 따라가며 봅니다. |
| 앱 | `music.html` | 음악 앱 그 자체. 넓은 화면에서는 아이폰에 담기고, 휴대폰에서는 화면을 가득 채웁니다. |
| 컴포넌트 | `components.html` | Figma 파일처럼 컴포넌트 세트와 변형을 늘어놓은 시트. 고르고, 속성을 바꾸고, 앱에서 찾아봅니다. |
| 원리 | `lab.html` | 유리를 네 겹으로 뜯어 보고, 투명도를 밀어 보고, 앱 아이콘을 겹겹이 벌려 보고, 굴절과 광학, 스프링을 만져 보고, 내 유리를 만들어 코드로 가져갑니다. |
| 코딩 가이드 | `guide/` | HTML·CSS와 SwiftUI 두 트랙의 개발 문서. |

## 실행

빌드 과정이 없습니다. `index.html`을 브라우저로 열면 됩니다. 파일로 직접 열면 브라우저가 3D 모델 파일을 막는데, 그때는 미리 그려 둔 아이폰 그림 위에서 앱이 움직입니다. 로컬 서버로 열면 3D로 보입니다.

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

굴절은 브라우저에 따라 두 가지 방식으로 그립니다.

- **Chrome, Edge 등 Chromium 계열:** `backdrop-filter: url(#필터)`로 유리 뒤 화면을 바로 굴절시킵니다.
- **Safari(아이패드·아이폰의 모든 브라우저 포함), Firefox:** 이 방식을 지원하지 않아 *거울 방식*을 씁니다. 유리 뒤에 있는 요소를 복제해 유리 안에 같은 위치로 깔고, 그 복제본에 일반 `filter: url(#필터)`를 겁니다. 거울 대상이 지정되지 않은 유리는 `blur()` 대체 스타일로 보입니다.

Chromium에서 주소 끝에 `?lg=mirror`를 붙이면 거울 방식을 시험해 볼 수 있습니다.

거울 방식에서 WebKit은 복제본 안에 따로 합성되는 것(넘기는 칸, `backdrop-filter`, `will-change`, 애니메이션)이 있으면 필터를 건너뜁니다. 그래서 엔진이 복제본에서는 이것들을 모두 끄고 스크롤 위치만 옮깁니다. `overflow: hidden`인 칸을 스크립트로 넘긴다면 `data-scroll`을 붙여 주세요. 그 칸의 위치도 함께 옮깁니다.

WebKit은 한 번 만든 필터를 계속 쓰기 때문에 값만 바꾸면 화면이 그대로입니다. 엔진은 값이 바뀔 때마다 필터의 `id`를 바꿔 새로 만들게 하고, 새 변위 맵은 그림을 다 읽은 뒤에 갈아 끼웁니다. 필터 계산은 픽셀 수만큼 시간이 들어서, 유리 속 그림은 1pt에 1.5~2픽셀로 그린 다음 화면 배율로 늘립니다.

## 유리 한 장은 네 겹

```
① 면      feComponentTransfer 밝기 표: 뒤 화면의 밝기를 유리에서 보일 밝기로 옮깁니다
② 굴절    feDisplacementMap: 가장자리에서 가까운 곳만 안쪽 상을 끌어옵니다
③ 테두리  위아래에 0.6px 빛 한 줄씩, 둘레에 0.5px 선 하나
④ 그림자  떠 있다는 것만 알려 주는 옅은 그림자 하나
```

그라데이션, 둘레를 도는 무지개 링, 포인터를 따라다니는 조명은 쓰지 않습니다. 재 본 화면에 없었기 때문입니다. 값은 `kit/kit.js`의 `TONES`(밝기 표)와 `SPEC`(굴절 폭과 세기), `kit/kit.css`의 테두리·그림자 변수에 모여 있습니다.

## 컴포넌트 (`kit/`)

속성 하나가 Figma의 변형 속성 하나에 대응하는 웹 컴포넌트 17개입니다. 앱과 컴포넌트 시트가 똑같은 요소를 씁니다.

```html
<link rel="stylesheet" href="kit/kit.css">

<div data-kit data-glass-root style="position:relative; width:375px; height:320px; overflow:hidden">
  <!-- 유리 뒤의 화면 -->
  <div data-glass-behind class="scroller" style="position:absolute; inset:0; overflow:auto">…</div>
  <!-- 유리 -->
  <glass-mini-player song="Raindrop" artist="Frédéric Chopin" art="preludes" placement="expanded"
    style="position:absolute; left:21px; bottom:91px"></glass-mini-player>
  <glass-tab-bar selected="home" state="regular"
    style="position:absolute; left:21px; bottom:21px"></glass-tab-bar>
</div>

<script src="js/glass.js"></script>
<script src="kit/icons.js"></script>
<script src="kit/data.js"></script>
<script src="kit/kit.js"></script>
```

| 층 | 요소 |
| --- | --- |
| 조작 층 (유리) | `glass-tab-bar` `glass-mini-player` `glass-button` `glass-button-group` `glass-avatar` `glass-menu` |
| 내용 층 (유리 없음) | `music-section` `music-search-field` `music-top-pick` `music-feature` `music-hero` `music-cell` `music-live` `music-song` `music-episode` `music-tile` `music-actions` |

앱과 아이폰도 한 줄로 붙입니다.

```js
MusicApp.mount(el, { full: true, start: 'home' });    // 앱만 (kit/app.js)
Phone3D.mount(el, { start: 'home' });                 // 3D 아이폰에 담긴 앱 (kit/phone.js)
```

`kit/phone.js`는 몸체만 WebGL(three.js)로 그리고 화면 자리에는 앱의 DOM을 그대로 얹습니다. 그래서 글자가 선명하고, 기울어진 채로도 눌립니다. three.js와 모델은 보일 때 한 번만 불러옵니다.

## 굴절 엔진 (`js/glass.js`)

파일 하나만 가져가면 다른 프로젝트에서도 쓸 수 있습니다.

```html
<div id="card">…</div>
<script src="js/glass.js"></script>
<script>
  LiquidGlass.attach(document.getElementById('card'), {
    refraction: 60,   // 굴절 강도 (feDisplacementMap scale)
    bezel: 16.5,      // 굴절이 일어나는 가장자리 폭(px)
    blur: 0.7,        // 굴절 전 흐림(px)
    dispersion: 0,    // 색수차 0~1
    saturation: 1.3,  // 채도
    pill: true,       // 양 끝이 반원인 알약 모양. 너비가 바뀌어도 맵을 다시 그리지 않음 (선택)
    tone: [0.475, 0.53, 0.59, 0.64, 0.69, 0.78, 0.88, 0.95, 0.973], // 밝기 표 (선택)
    soft: [18, 0.55, 0.13], // 섞을 번진 상의 흐림(px), 검은 곳과 흰 곳에서 선명한 상의 몫 (선택)
    mirror: document.querySelector('.stage'), // Safari·Firefox에서 유리 안에 복제할 뒤쪽 요소 (선택)
    ripple: true,     // 누른 자리에서 물결이 번짐 (선택). { slots, strength, bounce, ring }로 세부 조정
  });

  // 원하는 때에 직접 물결을 일으킬 수도 있습니다 (요소 왼쪽 위 기준 px, 비우면 가운데)
  LiquidGlass.ripple(document.getElementById('card'), 120, 60);
</script>
```

1. 요소의 크기, 모서리 반경, 베젤 폭으로 변위 맵을 캔버스에 그립니다. R은 가로, G는 세로, 128은 제자리입니다.
2. 맵을 SVG `<feImage>`로 불러와 `<feDisplacementMap>`으로 배경 픽셀을 밀어냅니다.
3. `backdrop-filter: url(#필터)`로 요소 뒤의 화면에 겁니다. 지원하지 않는 브라우저에서는 뒤쪽 요소의 복제본에 `filter: url(#필터)`를 겁니다.

물결은 동심원 고리를 그린 두 번째 변위 맵입니다. 누른 점에 그 맵을 놓고 1초 안팎에 걸쳐 크기를 키우며 세기를 줄입니다. 동작 줄이기 설정에서는 일어나지 않습니다.

## 파일

```
index.html  music.html  components.html  lab.html
css/style.css     네 페이지가 함께 쓰는 바탕 (위쪽 막대, 글자, 단추, 푸터)
css/*.css         페이지마다 하나씩
js/glass.js       굴절 엔진
js/nav.js         위쪽 막대
js/*.js           페이지마다 하나씩
kit/              컴포넌트(kit) · 앱(app) · 3D 아이폰(phone) · 컴포넌트 시트(sheet) · 아이콘 · 노래 정보
guide/            코딩 가이드
vendor/           three.js (MIT). three.entry.js에 적은 것만 묶었습니다
assets/music/     앨범 커버, 음원
assets/icon-layers.webp  앱 아이콘 분해도. 3D를 못 쓸 때의 그림
assets/phone/     iPhone 18 Pro 모델 (GLB, AR용 USDZ), 3D를 못 쓸 때의 그림
assets/*.jpg      원리·가이드 페이지의 배경 사진과 그림
```

`main`에 올리면 `.github/workflows/pages.yml`이 GitHub Pages로 배포합니다.

## 출처

**음악.** 곡마다 40초씩 잘라 담았습니다.

| 곡 | 녹음 | 이용 조건 |
| --- | --- | --- |
| 쇼팽 전주곡 「빗방울」, 녹턴, 왈츠, 환상 즉흥곡 | Musopen, [`musopen-chopin`](https://archive.org/details/musopen-chopin) | CC0 |
| 바흐 「골드베르크 변주곡」 아리아 | Kimiko Ishizaka, [`OpenGoldbergVariations`](https://archive.org/details/OpenGoldbergVariations) | CC0 |
| 바흐 「평균율 클라비어곡집」 1권 전주곡 1번 | Kimiko Ishizaka, [`bach-well-tempered-clavier-book-1`](https://archive.org/details/bach-well-tempered-clavier-book-1) | CC0 |
| 그리그 「페르 귄트」, 멘델스존 「헤브리디스」, 드보르자크 「아메리카」, 스메타나 「몰다우」, 모차르트 「피가로의 결혼」 | Musopen, [`MusopenCollectionAsFlac`](https://archive.org/details/MusopenCollectionAsFlac) | 퍼블릭 도메인 |

**앨범 커버.** 모두 이 사이트를 위해 새로 디자인했습니다. 실제 음반의 커버나 음악가의 사진은 쓰지 않았습니다. 바탕에 쓴 그림은 Art Institute of Chicago가 CC0으로 공개한 소장품입니다.

- 르누아르 [「피아노 치는 여인」](https://www.artic.edu/artworks/25825), 휘슬러 [「녹턴: 푸른색과 금색」](https://www.artic.edu/artworks/56905)·[「기타 연주자」](https://www.artic.edu/artworks/19757), 드가 [「카페 가수」](https://www.artic.edu/artworks/84076)·[「스타」](https://www.artic.edu/artworks/60656), 롱기 [「음악가의 초상」](https://www.artic.edu/artworks/88374)
- 툴루즈로트레크 [「잔 아브릴」](https://www.artic.edu/artworks/67181)·[「물랭루주에서」](https://www.artic.edu/artworks/61128)·「디방 자포네」·「앙바사되르: 아리스티드 브뤼앙」, 셰레 「팔레 드 글라스」, 포랭 [「오케스트라」](https://www.artic.edu/artworks/133504)
- 몽티셀리 [「메피스토」](https://www.artic.edu/artworks/103391), 르그로 [「더블베이스 연주자」](https://www.artic.edu/artworks/70), 빈 자기 [「트럼펫 연주자」](https://www.artic.edu/artworks/19146), 사다히데 [「아코디언을 켜는 미국 여인」](https://www.artic.edu/artworks/32286), 하넷 [「낡은 바이올린」](https://www.artic.edu/artworks/135454)
- 카유보트 「파리의 거리, 비 오는 날」, 호쿠사이 「가나가와 앞바다의 높은 파도 아래」, 모네 「수련」

**배경 사진과 그림.**

| 파일 | 내용 | 출처 · 이용 조건 |
|---|---|---|
| `photo-*.jpg` | 시애틀, 시카고, 샌프란시스코, 샌디에이고, 뉴욕, 빅서와 캘리포니아 해안, 모뉴먼트 밸리 | Carol M. Highsmith Archive, Library of Congress · 퍼블릭 도메인 |
| `art-great-wave.jpg` | 가쓰시카 호쿠사이, 「가나가와 앞바다의 높은 파도 아래」(1830–33) | Art Institute of Chicago · CC0 |
| `art-paris-rainy-day.jpg` | 귀스타브 카유보트, 「파리의 거리, 비 오는 날」(1877) | Art Institute of Chicago · CC0 |
| `art-grande-jatte.jpg` | 조르주 쇠라, 「그랑드 자트 섬의 일요일 오후」(1884–86) | Art Institute of Chicago · CC0 |
| `art-water-lilies.jpg` | 클로드 모네, 「수련」(1906) | Art Institute of Chicago · CC0 |
| `art-bedroom.jpg` | 빈센트 반 고흐, 「침실」(1889) | Art Institute of Chicago · CC0 |
| `art-starry-night.jpg` | 빈센트 반 고흐, 「별이 빛나는 밤」(1889, MoMA) | Google Arts & Culture 사진, 위키미디어 공용 · 퍼블릭 도메인 |
| `poster-bruant.jpg`, `poster-divan.jpg` | 앙리 드 툴루즈로트레크, 「앙바사되르: 아리스티드 브뤼앙」(1892), 「디방 자포네」(1893) | Art Institute of Chicago · CC0 |
| `poster-palais-de-glace.jpg` | 쥘 셰레, 「팔레 드 글라스」(1891) | Art Institute of Chicago · CC0 |
| `illust-*.jpg` | 【推しの子】 일러스트 | 저작권자 소유. © 赤坂アカ×横槍メンゴ／集英社・【推しの子】製作委員会 |

**3D 모델.** `assets/phone/`의 iPhone 18 Pro 모델은 저작권이 Apple에 있습니다. 웹에서 쓸 수 있도록 GLB로 바꾸고 화면을 비워 그 자리에 앱을 얹었습니다.

**글꼴.** Apple 기기에서는 시스템 글꼴을, 그 밖에서는 [Inter](https://github.com/rsms/inter)(SIL Open Font License 1.1)를 씁니다.

## 참고

- [Apple Human Interface Guidelines · Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- MDN [`backdrop-filter`](https://developer.mozilla.org/ko/docs/Web/CSS/backdrop-filter), [`feDisplacementMap`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/feDisplacementMap)
- velog, [「Apple Liquid Glass UI 패턴」](https://velog.io/@tristanjung1006/Web-Apple-Liquid-Glass-UI-%ED%8C%A8%ED%84%B4): 스프링 곡선 `cubic-bezier(0.34, 1.56, 0.64, 1)`, 드래그 임계값과 탄성 범위

Apple, Apple Music, iPhone, SwiftUI, Liquid Glass는 Apple Inc.의 상표이며, `assets/apple-*.png`는 Apple이 공개한 이미지입니다. 이 저장소는 Apple과 관련이 없는 학습용 작업입니다.
