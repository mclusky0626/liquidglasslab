# Liquid Glass Lab

Apple의 **리퀴드 글래스(Liquid Glass)** 를 HTML, CSS, SVG로 만들고, 직접 끌고 누르고 값을 바꿔 보며 배우는 참여형 학습 페이지입니다.
구성은 Apple의 [AirPods Pro 소개 페이지](https://www.apple.com/kr/airpods-pro/)처럼 고정 로컬 내비게이션, 큰 헤드라인, 하이라이트 갤러리, 타일, 비교 표, 각주로 이어집니다.

사이트는 세 쪽으로 나뉩니다.

| 페이지 | 파일 | 성격 |
| --- | --- | --- |
| 개요 | `index.html` | 체험 중심. 설명은 짧게, 누르고 끌어 보는 무대는 크게. 유리를 누르면 물결이 번집니다. |
| 원리 · 실험실 | `lab.html` | 설명 중심. 레이어, 변위 맵, 광학, 인터랙션, 성능, 비교, 접근성을 하나씩 뜯어 봅니다. |
| 코딩 가이드 | `guide/` | HTML·CSS와 SwiftUI 두 트랙의 개발 문서. |

## 실행

빌드 과정이 없습니다. `index.html`을 브라우저로 열면 개요부터 볼 수 있습니다. 적응형 색조 체험은 배경 그림의 밝기를 캔버스로 읽기 때문에, 파일로 직접 열면 배경별 기본값으로 대신합니다. 로컬 서버로 열면 실제 밝기를 읽습니다.

```bash
# 또는 간단한 로컬 서버
python3 -m http.server 8000
# → http://localhost:8000
```

굴절은 브라우저에 따라 두 가지 방식으로 그립니다.

- **Chrome, Edge 등 Chromium 계열:** `backdrop-filter: url(#필터)`로 유리 뒤 화면을 바로 굴절시킵니다.
- **Safari(아이패드·아이폰의 모든 브라우저 포함), Firefox:** 이 방식을 지원하지 않아 *거울 방식*을 씁니다. 유리 뒤에 있는 요소를 복제해 유리 안에 같은 위치로 깔고, 그 복제본에 일반 `filter: url(#필터)`를 겁니다. 거울 대상이 지정되지 않은 유리는 `blur()` 대체 스타일로 보입니다.

Chromium에서 주소 끝에 `?lg=mirror`를 붙이면 거울 방식을 시험해 볼 수 있습니다.

## 페이지 구성

### 개요 (`index.html`)

| 섹션 | 직접 해 볼 것 |
| --- | --- |
| 히어로 | 샌프란시스코 야경 위의 유리 렌즈를 누르면 물결이 번지고, 끌어서 옮길 수 있음 |
| 파동 | 모네 「수련」 어디든 누르면 연못처럼 물결이 퍼짐. 유리 버튼(재생 · 좋아요 · 공유)도 누를 때마다 출렁임 |
| 굴절 | 시카고 빌딩 위로 유리를 끌고 공기 · 물 · 유리 · 다이아몬드로 재질 바꾸기 |
| 유동성 | 「별이 빛나는 밤」 위의 유리 조각을 가까이 끌면 물방울처럼 이어 붙음 |
| 적응형 색조 | 카드를 밝은 곳과 어두운 곳으로 옮기면 뒤의 밝기를 읽어 글자색이 바뀜. 배경 다섯 가지 |
| 탄성 | 탭 바의 선택 표시를 끌거나 탭을 누르면 늘어났다가 튕기며 자리를 찾음 |
| 더 알아보기 | 실험실, 웹 가이드, SwiftUI 가이드로 가는 카드 |

### 원리 · 실험실 (`lab.html`)

| 섹션 | 직접 해 볼 것 |
| --- | --- |
| 히어로 | 유리 렌즈를 끌어 큰 글자 위로 옮기기, 렌즈 모양 바꾸기 (캡슐 · 원 · 카드) |
| 일단 핵심부터 | 굴절 · 반사광 · 유동성 · 적응형 색조 · 레이어 갤러리 넘기기, 재생/일시 정지 |
| 구조 | 네 레이어(흐림·굴절 / 프레넬 / 테두리 / 동적 조명)를 하나씩 끄고 켜기, 분해도 펼치기 |
| 굴절 | 굴절 강도 · 베젤 · 색수차 · 흐림 · 반경을 바꾸며 생성되는 SVG 필터 코드와 변위 맵 보기 |
| 광학 | 스넬의 법칙 도해에서 빛줄기를 끌고 굴절률을 바꿔 굴절각 · 밀림 거리 · 프레넬 반사율 읽기 |
| 인터랙션 | 유리로 변하는 세그먼트 컨트롤 · 스위치 · 슬라이더, 페이지 전체에 적용되는 스프링 곡선 |
| 사용 경험 | 사진 보관함(줄어드는 탭 바, 사진 보기와 넘기기), 떠 있는 내비게이션 버튼, Apple 공식 제어 센터 화면 위의 버튼 · 밝기 · 음량 조작, 잠금 화면의 알림 펼치기와 손전등 |
| 직접 만들기 | 프리셋 · 모양 · 배경 · 광학 · 표면 값을 바꾸고 **동작하는 HTML 파일 전체를 복사** |
| 성능 | 유리 개수와 방식(굴절 / 블러 / 없음)을 바꾸며 이 기기의 fps 측정 |
| 비교 | 리퀴드 글래스 · 글래스모피즘 · iOS 7 반투명 비교, 각 스타일로 빌더 열기 |
| 접근성 | 투명도 줄이기 · 동작 줄이기 · 대비 높이기를 페이지 전체에 적용 |

## 원리 요약

```
배경 ─► feGaussianBlur ─► feDisplacementMap(변위 맵) ─► R·G·B 분리 후 screen 합성 ─► saturate
                                   ▲
                 캔버스로 그린 변위 맵 (R = 가로, G = 세로, 128 = 제자리)
```

1. `js/glass.js`가 요소의 크기 · 모서리 반경 · 베젤 폭으로 변위 맵을 그립니다. 가장자리에서 안쪽으로 들어갈수록 원호 모양으로 변위가 줄어 평평한 가운데는 그대로 보입니다.
2. 맵을 SVG `<feImage>`로 불러와 `<feDisplacementMap>`으로 배경 픽셀을 밀어냅니다.
3. `backdrop-filter: url(#필터)`로 요소 뒤의 화면에 겁니다. 지원하지 않는 브라우저에서는 뒤쪽 요소의 복제본에 `filter: url(#필터)`를 겁니다.
4. 그 위에 프레넬 그라데이션(`::before`), 원뿔형 테두리 링(`::after`), 포인터를 따라가는 방사형 조명을 겹칩니다.

## 코딩 가이드 (`guide/`)

실험실과 함께 배포되는 개발 문서 형식의 가이드입니다. 위쪽 탭으로 두 트랙을 오갑니다.

- **HTML · CSS:** 흐린 판 → 테두리와 반사광 → 프레넬과 조명 → 변위 맵 → SVG 필터 굴절 → 색수차의 6단계. 단계마다 코드를 바로 고쳐 결과를 보는 실행 예제가 있고, Safari·Firefox 대응, 움직임, 접근성, 성능, 전체 코드까지 다룹니다.
- **SwiftUI:** `glassEffect`, `Glass` 변형, 버튼 스타일, `GlassEffectContainer`, 모핑, `glassEffectUnion`, 탭 바, 툴바, 스크롤 가장자리, 배경 확장, UIKit, 하위 버전 대응, 접근성. API 선언과 사용 가능 버전은 Apple Developer 문서를 기준으로 썼고, 각 예제 옆의 미리보기는 웹으로 흉내 낸 근사입니다.

## 파일

```
index.html        개요 페이지 마크업
lab.html          원리 · 실험실 페이지 마크업
css/style.css     디자인 토큰, 유리 컴포넌트, 실험실 섹션 스타일 (개요도 함께 씀)
css/overview.css  개요 전용 스타일
js/glass.js       굴절 엔진 (변위 맵 생성 + SVG 필터 연결 + 누르면 번지는 물결)
js/main.js        실험실 섹션별 인터랙션
js/overview.js    개요 체험 인터랙션
guide/          코딩 가이드 (index.html, guide.css, guide.js)
assets/         Apple 공식 화면 이미지, 배경 사진·명화·포스터·일러스트
```

배경은 그라데이션 대신 실제 이미지를 씁니다. 유리는 뒤에 무엇이 있느냐에 따라 보이는 모습이 달라지므로, 직선이 많은 도시 사진, 색이 넓게 퍼진 풍경, 붓 자국이 촘촘한 명화, 면이 큰 포스터, 일러스트를 고루 깔았습니다.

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
| `illust-*.jpg` | 【推しの子】 일러스트 | 저작권자 소유 (아래 참고) |

포스터는 팝아트의 뿌리로 꼽히는 1890년대 석판 포스터입니다. 워홀·리히텐슈타인 같은 1960년대 팝아트는 아직 저작권이 살아 있어 넣지 않았습니다.

`glass.js`는 다른 프로젝트에서도 쓸 수 있습니다.

```html
<div class="glass" id="card">…</div>
<script src="js/glass.js"></script>
<script>
  LiquidGlass.attach(document.getElementById('card'), {
    refraction: 70,   // 굴절 강도 (feDisplacementMap scale)
    bezel: 24,        // 굴절이 일어나는 가장자리 폭(px)
    dispersion: 0.3,  // 색수차 0~1
    blur: 1.5,        // 굴절 전 흐림(px)
    saturation: 1.6,  // 채도
    mirror: document.querySelector('.stage'), // Safari·Firefox에서 유리 안에 복제할 뒤쪽 요소 (선택)
    ripple: true,     // 누른 자리에서 물결이 번짐 (선택). { slots, strength, bounce, ring }로 세부 조정
  });

  // 원하는 때에 직접 물결을 일으킬 수도 있습니다 (요소 왼쪽 위 기준 px, 비우면 가운데)
  LiquidGlass.ripple(document.getElementById('card'), 120, 60);
</script>
```

물결은 동심원 고리를 그린 두 번째 변위 맵입니다. 누른 점에 그 맵을 놓고 1초 안팎에 걸쳐 크기를 키우며 세기를 줄입니다. 칸(`slots`, 기본 3)만큼 물결이 겹칠 수 있고, 굴절이 0인 투명한 판도 물결이 퍼지는 동안에만 필터를 켭니다. 동작 줄이기 설정에서는 일어나지 않습니다.

## 참고

- velog, [「Apple Liquid Glass UI 패턴」](https://velog.io/@tristanjung1006/Web-Apple-Liquid-Glass-UI-%ED%8C%A8%ED%84%B4): 레이어 구성, 스프링 곡선 `cubic-bezier(0.34, 1.56, 0.64, 1)`, 드래그 임계값과 탄성 범위
- [Apple Human Interface Guidelines · Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- MDN [`backdrop-filter`](https://developer.mozilla.org/ko/docs/Web/CSS/backdrop-filter), [`feDisplacementMap`](https://developer.mozilla.org/en-US/docs/Web/SVG/Element/feDisplacementMap)

Apple, iPhone, Liquid Glass는 Apple Inc.의 상표이며, `assets/apple-*.png`는 Apple이 공개한 이미지입니다. 배경 일러스트(`assets/illust-*.jpg`)의 저작권은 각 저작권자에게 있습니다(【推しの子】 © 赤坂アカ×横槍メンゴ／集英社・【推しの子】製作委員会). 사진·명화·포스터의 출처는 위 표에 적었습니다. 이 저장소는 Apple과 관련이 없는 학습용 데모입니다.
