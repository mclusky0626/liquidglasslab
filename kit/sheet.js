/* =====================================================================
   컴포넌트 시트. Figma의 컴포넌트 파일처럼 세트 · 변형 · 속성으로 정리해 보여 줍니다.
   여기 놓인 것은 그림이 아니라 앱이 쓰는 요소 그대로라, 눌러 쓰면 속성 패널도 따라 바뀝니다.

     Sheet.mount(document.getElementById('sheet'));
   ===================================================================== */
(function (global) {
  'use strict';

  const Kit = global.Kit;
  const { ALBUMS, TRACKS, LISTS, GENRES, EPISODES } = Kit.data;
  const { esc } = Kit.util;
  const icon = Kit.icon;

  const make = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const attrs = (o) => Object.entries(o).map(([k, v]) => (v === true ? ` ${k}` : v == null || v === false || v === '' ? '' : ` ${k}="${esc(v)}"`)).join('');
  const tag = (name, o = {}) => `<${name}${attrs(o)}></${name}>`;
  const album = (id) => ({ art: id, name: ALBUMS[id].title, sub: ALBUMS[id].artist });
  const row = (id, o) => tag('music-song', Object.assign({ art: TRACKS[id].album, name: TRACKS[id].title, artist: TRACKS[id].artist }, o));

  /* ---------- 바탕 ---------- */
  const look = (c) => ({ tone: c.tone, tint: c.tint, accent: c.accent });
  const LOOKS = {
    white: { name: 'White', swatch: '#fff' },
    blue: Object.assign({ name: 'Blue', swatch: LISTS.quiet.tint }, look(LISTS.quiet)),
    sand: Object.assign({ name: 'Sand', swatch: LISTS.cabaret.tint }, look(LISTS.cabaret)),
    olive: Object.assign({ name: 'Olive', swatch: LISTS.strings.tint }, look(LISTS.strings)),
  };
  function paint(el, key) {
    const l = LOOKS[key] || LOOKS.white;
    if (l.tone) {
      el.dataset.tone = l.tone;
      el.style.setProperty('--tint', l.tint);
      el.style.setProperty('--accent', l.accent);
    } else {
      delete el.dataset.tone;
      el.style.removeProperty('--tint');
      el.style.removeProperty('--accent');
    }
  }

  /* ---------- 유리 뒤에 깔리는 화면 조각 ----------
     유리는 뒤에 무언가 있어야 보입니다. 앱의 실제 화면을 잘라 깔았습니다 */
  const cells = (ids) => `<div class="hs">${ids.map((id) => tag('music-cell', album(id))).join('')}</div>`;
  const rows = (ids) => `<div class="rows">${ids.map((id) => row(id)).join('')}</div>`;
  const SCENES = {
    bottom: (bg) => (bg === 'white'
      ? `<div style="margin-top:-96px">${cells(['hebrides', 'preludes', 'peergynt'])}<section class="sec">${tag('music-section', { name: 'Chamber Music Favourites' })}${cells(['american', 'mavlast', 'wtc'])}</section></div>`
      : `<div style="margin-top:-30px">${rows(['goldberg-aria', 'nocturne', 'wtc-prelude-c', 'impromptu', 'valse'])}</div>`),
    top: (bg) => (bg === 'white'
      ? `<div style="width:375px;margin:-8px 0 0 calc(50% - 44px)">${rows(['american', 'goldberg-aria', 'figaro', 'nocturne'])}</div>`
      : `<div style="margin:34px 20px"><img src="${Kit.cover(bg === 'sand' ? 'cabaret' : bg === 'olive' ? 'strings' : 'quiet')}" alt="" style="width:100%;border-radius:10px"></div>`),
    list: () => `<div style="margin-top:6px">${rows(['american', 'goldberg-aria', 'impromptu', 'figaro', 'valse', 'mountain-king', 'morning', 'nocturne'])}</div>`,
  };

  const SONG_MENU = [
    { id: 'next', icon: 'queue', label: 'Play Next', quick: true },
    { id: 'save', icon: 'plus', label: 'Add', quick: true },
    { id: 'share', icon: 'share', label: 'Share', quick: true },
    { id: 'play', icon: 'play', label: 'Play' },
    { id: 'fav', icon: 'star', label: 'Favorite' },
    { rule: true },
    { id: 'album', icon: 'album', label: 'Go to Album' },
    { id: 'artist', icon: 'person', label: 'Go to Artist' },
  ];
  const LIST_MENU = [
    { id: 'play', icon: 'play', label: 'Play' },
    { id: 'shuffle', icon: 'shuffle', label: 'Shuffle' },
    { rule: true },
    { id: 'save', icon: 'plus', label: 'Add to Library' },
    { id: 'share', icon: 'share', label: 'Share' },
  ];

  /* ---------- 속성의 종류 ----------
     pick    여럿 중 하나      flag  켜고 끄기      text  글      bg  바탕 (요소가 아니라 놓인 자리의 속성) */
  const pick = (key, name, of) => ({ key, name, type: 'pick', of });
  const flag = (key, name) => ({ key, name, type: 'flag' });
  const text = (key, name) => ({ key, name, type: 'text' });
  const BG = { key: 'bg', name: 'Backdrop', type: 'bg' };
  const covers = Object.keys(ALBUMS).map((id) => [id, ALBUMS[id].title]);

  /* =====================================================================
     세트 목록
       at      화면에서 놓이는 자리 (유리는 막대 자리나 위쪽 버튼 자리에 놓아야 진짜처럼 보입니다)
       size    조각의 [너비, 높이]
       where   이 컴포넌트가 쓰이는 화면 [이름, 앱 주소]
     ===================================================================== */
  const SETS = [
    {
      tag: 'glass-tab-bar', name: 'Tab Bar', ko: '탭 막대', glass: 'bar', at: 'bars', scene: 'bottom', size: [375, 152],
      about: '앱의 큰 갈래를 오갑니다. 내용을 아래로 넘기면 지금 탭과 검색, 두 원으로 접힙니다.',
      props: [pick('selected', 'Selected', Kit.TABS), pick('state', 'State', [['regular', 'Regular'], ['minimized', 'Minimized']]), BG],
      variants: [{ selected: 'home', state: 'regular' }, { selected: 'home', state: 'minimized' }, { selected: 'library', state: 'regular', bg: 'blue' }, { selected: 'library', state: 'minimized', bg: 'blue' }],
      spec: [['막대', '333 × 62'], ['화면 옆 · 아래에서', '21'], ['선택 표시', '80.6 × 54, 안쪽 4'], ['탭 간격', '61'], ['접힌 원', '48, 옆 · 아래에서 28'], ['이름', '10 Medium']],
      where: [['홈', 'home'], ['둘러보기', 'new'], ['재생 목록', 'list:quiet']],
      swift: () => `TabView(selection: $tab) {
    Tab("Home", systemImage: "house.fill", value: .home) { HomeView() }
    Tab("New", systemImage: "square.grid.2x2.fill", value: .new) { NewView() }
    Tab("Radio", systemImage: "dot.radiowaves.left.and.right", value: .radio) { RadioView() }
    Tab("Library", systemImage: "music.note.square.stack.fill", value: .library) { LibraryView() }
    Tab(value: .search, role: .search) { SearchView() }
}
.tabBarMinimizeBehavior(.onScrollDown)`,
    },
    {
      tag: 'glass-mini-player', name: 'Mini Player', ko: '미니 플레이어', glass: 'mini', at: 'bars', scene: 'bottom', size: [375, 118],
      about: '재생 중인 곡을 탭 막대 위에 띄웁니다. 탭 막대가 접히면 두 원 사이로 내려오고, 누르면 지금 재생 중 화면으로 커집니다.',
      props: [text('song', 'Song'), text('artist', 'Artist'), pick('art', 'Cover', covers), pick('placement', 'Placement', [['expanded', 'Expanded'], ['inline', 'Inline']]), flag('playing', 'Playing'), BG],
      variants: [
        { song: 'Raindrop', artist: 'Frédéric Chopin', art: 'preludes', placement: 'expanded' },
        { song: 'Raindrop', artist: 'Frédéric Chopin', art: 'preludes', placement: 'inline' },
        { song: 'Aria', artist: 'Kimiko Ishizaka', art: 'goldberg', placement: 'expanded', playing: true, bg: 'blue' },
        { song: 'Aria', artist: 'Kimiko Ishizaka', art: 'goldberg', placement: 'inline', playing: true, bg: 'blue' },
      ],
      spec: [['펼침', '333 × 48, 아래에서 91'], ['접힘', '196 × 48, 아래에서 28'], ['커버', '30 × 30, 모서리 7'], ['제목 · 가수', '13 Semibold · 12 Regular'], ['누르는 자리', '44 × 44']],
      where: [['홈', 'home'], ['재생 목록', 'list:quiet']],
      swift: () => `TabView { /* … */ }
    .tabViewBottomAccessory { MiniPlayer() }

struct MiniPlayer: View {
    @Environment(\\.tabViewBottomAccessoryPlacement) var placement

    var body: some View {
        HStack {
            SongLabel(song)
            Spacer()
            Button("Play", systemImage: "play.fill") { player.toggle() }
            if placement != .inline {
                Button("Next", systemImage: "forward.fill") { player.next() }
            }
        }
        .labelStyle(.iconOnly)
    }
}`,
    },
    {
      tag: 'glass-button', name: 'Button', ko: '유리 버튼', glass: 'button', at: 'float', scene: 'top', size: [172, 124],
      about: '화면 위쪽에 떠 있는 둥근 버튼입니다. 누르면 살짝 부풀었다가 돌아옵니다.',
      props: [pick('icon', 'Icon', ['back', 'more', 'close', 'search', 'plus', 'check', 'share', 'shuffle', 'star', 'download'].map((i) => [i, i])), text('label', 'Label'), BG],
      variants: [{ icon: 'back', label: 'Back' }, { icon: 'back', label: 'Back', bg: 'blue' }, { icon: 'more', label: 'More', bg: 'sand' }, { icon: 'more', label: 'More', bg: 'olive' }],
      spec: [['지름', '44'], ['아이콘', '28'], ['눌렀을 때', '1.1배'], ['화면 옆에서', '16']],
      where: [['재생 목록', 'list:quiet'], ['앨범', 'album:goldberg'], ['보관함 › 노래', 'page:songs']],
      swift: (p) => `Button("${p.label || 'Back'}", systemImage: "${{ back: 'chevron.left', more: 'ellipsis', close: 'xmark', search: 'magnifyingglass', plus: 'plus', check: 'checkmark', share: 'square.and.arrow.up', shuffle: 'shuffle', star: 'star', download: 'arrow.down' }[p.icon] || 'ellipsis'}") {
    // …
}
.labelStyle(.iconOnly)
.frame(width: 44, height: 44)
.glassEffect(.regular.interactive(), in: .circle)`,
    },
    {
      tag: 'glass-button-group', name: 'Button Group', ko: '버튼 묶음', glass: 'button', at: 'float', scene: 'top', size: [232, 124],
      about: '하는 일이 가까운 버튼끼리 유리 한 장을 나눠 씁니다. 하는 일이 다르면 따로 띄웁니다.',
      props: [pick('icons', 'Icons', [['person-add:Add People, share:Share', 'Add · Share'], ['shuffle:Shuffle, repeat:Repeat', 'Shuffle · Repeat'], ['plus:Add, download:Download, share:Share', 'Add · Download · Share']]), BG],
      variants: [{ icons: 'person-add:Add People, share:Share' }, { icons: 'person-add:Add People, share:Share', bg: 'blue' }, { icons: 'person-add:Add People, share:Share', bg: 'sand' }],
      spec: [['크기', '101 × 44'], ['버튼 하나', '50.5 × 44'], ['옆 유리와의 사이', '11']],
      where: [['재생 목록', 'list:quiet'], ['장르', 'genre:piano']],
      swift: () => `.toolbar {
    ToolbarItemGroup(placement: .topBarTrailing) {
        Button("Add People", systemImage: "person.badge.plus") { }
        Button("Share", systemImage: "square.and.arrow.up") { }
    }
    ToolbarSpacer(.fixed, placement: .topBarTrailing)
    ToolbarItem(placement: .topBarTrailing) {
        Menu("More", systemImage: "ellipsis") { /* … */ }
    }
}`,
    },
    {
      tag: 'glass-avatar', name: 'Avatar', ko: '프로필', glass: 'none', at: 'float', scene: 'top', size: [172, 124],
      about: '큰 제목 옆에 놓이는 계정 버튼입니다. 유리 테두리 안에 사진이 2pt 들어가 앉습니다.',
      props: [BG],
      variants: [{}, { bg: 'olive' }],
      spec: [['지름', '44'], ['사진', '40']],
      where: [['홈', 'home'], ['라디오', 'radio']],
      swift: () => `Image("avatar")
    .resizable()
    .frame(width: 40, height: 40)
    .clipShape(.circle)
    .padding(2)
    .glassEffect(.regular.interactive(), in: .circle)`,
    },
    {
      tag: 'glass-menu', name: 'Menu', ko: '메뉴', glass: 'card', at: 'float', scene: 'list', size: [330, 392],
      about: '누른 버튼 자리에서 자라나는 카드입니다. 자주 쓰는 것은 위에 나란히, 나머지는 줄로 둡니다.',
      props: [pick('items', 'Items', [[JSON.stringify(SONG_MENU), 'Song'], [JSON.stringify(LIST_MENU), 'Playlist']]), BG],
      variants: [{ items: JSON.stringify(SONG_MENU) }, { items: JSON.stringify(LIST_MENU), bg: 'blue' }],
      spec: [['너비', '250'], ['모서리', '28'], ['줄 높이', '44'], ['글', '17 Regular']],
      where: [['재생 목록', 'list:quiet'], ['보관함 › 노래', 'page:songs']],
      swift: () => `Menu("More", systemImage: "ellipsis") {
    ControlGroup {
        Button("Play Next", systemImage: "text.insert") { }
        Button("Add", systemImage: "plus") { }
        Button("Share", systemImage: "square.and.arrow.up") { }
    }
    Button("Play", systemImage: "play") { }
    Button("Favorite", systemImage: "star") { }
    Divider()
    Button("Go to Album", systemImage: "square.stack") { }
}`,
    },

    /* ---------- 내용 층 ---------- */
    {
      tag: 'music-section', name: 'Section Title', ko: '섹션 제목', at: 'page', size: [335, 60],
      about: '가로로 넘기는 줄마다 붙는 제목입니다. 더 있으면 화살표가 붙고 눌러 들어갑니다.',
      props: [text('name', 'Name'), flag('link', 'Link')],
      variants: [{ name: 'Recently Played', link: true }, { name: 'Top Picks for You' }],
      spec: [['글', '20 Bold, 줄 28'], ['위 간격', '30'], ['아래 간격', '11']],
      where: [['홈', 'home'], ['둘러보기', 'new']],
      swift: (p) => (p.link ? `NavigationLink { ListView() } label: {
    HStack(spacing: 2) {
        Text("${p.name}").font(.title3.bold())
        Image(systemName: "chevron.right").foregroundStyle(.secondary)
    }
}` : `Text("${p.name}")
    .font(.title3.bold())`),
    },
    {
      tag: 'music-search-field', name: 'Search Field', ko: '검색 칸', at: 'page', size: [375, 84],
      about: '내용 층에 있는 회색 칸입니다. 유리가 아닙니다. 글을 넣으면 마이크 자리에 지우기 버튼이 나옵니다.',
      props: [text('placeholder', 'Placeholder'), text('value', 'Value')],
      cap: (p) => `State=${p.value ? 'Filled' : 'Empty'}`,
      variants: [{ placeholder: 'Artists, Songs & More' }, { placeholder: 'Artists, Songs & More', value: 'Chopin' }],
      spec: [['크기', '335 × 44'], ['모서리', '22'], ['글', '17 Regular']],
      where: [['검색', 'search']],
      swift: () => `NavigationStack { GenreGrid() }
    .searchable(text: $query, prompt: "Artists, Songs & More")`,
    },
    {
      tag: 'music-top-pick', name: 'Top Pick', ko: '추천 카드', at: 'page', size: [267, 344],
      about: '홈 맨 위에 놓이는 가장 큰 카드입니다. 글자는 그림 아래쪽에 얹습니다.',
      props: [pick('img', 'Image', [['station', 'Station'], ['cabaret', 'Cabaret'], ['quiet', 'Quiet'], ['preludes', 'Préludes']]), text('kicker', 'Kicker'), text('name', 'Name'), text('sub', 'Subtitle')],
      variants: [{ img: 'station', kicker: 'Made for You', name: 'Your Station' }, { img: 'cabaret', kicker: 'New Playlist', name: 'Paris, After Dark', sub: 'Liquid Glass Lab' }],
      spec: [['크기', '227 × 302'], ['모서리', '13'], ['안쪽 여백', '16'], ['제목', '15 Semibold']],
      where: [['홈', 'home']],
      swift: () => `Image(pick.artwork)
    .resizable()
    .frame(width: 227, height: 302)
    .overlay(alignment: .bottomLeading) { PickLabel(pick).padding(16) }
    .clipShape(.rect(cornerRadius: 13))`,
    },
    {
      tag: 'music-feature', name: 'Feature', ko: '소개 카드', at: 'page', size: [347, 326],
      about: '둘러보기 맨 위에서 새 재생 목록이나 앨범 하나를 소개합니다. 다음 카드가 살짝 보여야 넘길 수 있다는 걸 압니다.',
      props: [pick('img', 'Image', [['quiet', 'Quiet'], ['goldberg', 'Goldberg'], ['hebrides', 'Hebrides'], ['ballet', 'Ballet']]), text('kicker', 'Kicker'), text('name', 'Name'), text('sub', 'Subtitle'), text('caption', 'Caption')],
      variants: [{ img: 'hebrides', kicker: 'Concert Overture', name: 'The Hebrides', sub: 'Felix Mendelssohn', caption: 'Waves, wind and one short tune.' }, { img: 'quiet', kicker: 'Updated Playlist', name: 'Quiet Piano', sub: 'Liquid Glass Lab', caption: 'Solo piano for late hours.' }],
      spec: [['너비', '307 (화면 − 68)'], ['그림', '307 × 204.6, 모서리 13'], ['제목', '20 Regular'], ['위쪽 작은 글', '11 Semibold']],
      where: [['둘러보기', 'new']],
      swift: () => `ScrollView(.horizontal) {
    LazyHStack(spacing: 12) {
        ForEach(features) { FeatureCard($0).containerRelativeFrame(.horizontal) { w, _ in w - 68 } }
    }
    .scrollTargetLayout()
}
.scrollTargetBehavior(.viewAligned)
.contentMargins(.horizontal, 20)`,
    },
    {
      tag: 'music-hero', name: 'Radio Hero', ko: '라디오 카드', at: 'page', size: [347, 448],
      about: '라디오 맨 위의 방송 카드입니다. 글이 놓이는 아래쪽 판은 그림에서 고른 색 하나로 칠합니다.',
      props: [pick('img', 'Image', [['a440', 'A 440'], ['storm', 'Storm'], ['moulin', 'Moulin']]), text('time', 'Time'), text('name', 'Name'), text('text', 'Text'), pick('panel', 'Panel', [['#8d7a7c', 'Rose'], ['#4e6f8d', 'Blue'], ['#7d5a3c', 'Brown']])],
      variants: [{ img: 'storm', time: 'On Air · Weather', name: 'Storm & Sea', text: 'Waves, thunder and a raindrop.', panel: '#4e6f8d' }, { img: 'a440', time: 'A 440 · All Day', name: 'A 440 Radio', text: 'Every recording in this app, in shuffled order.', panel: '#8d7a7c' }],
      spec: [['너비', '307'], ['그림', '307 × 300'], ['모서리', '13'], ['제목', '15 Semibold']],
      where: [['라디오', 'radio']],
      swift: () => `VStack(spacing: 0) {
    Image(show.artwork).resizable().aspectRatio(307 / 300, contentMode: .fill)
    ShowLabel(show).padding(16).background(show.panelColor)
}
.clipShape(.rect(cornerRadius: 13))`,
    },
    {
      tag: 'music-cell', name: 'Cell', ko: '커버 칸', at: 'page', size: [188, 232],
      about: '앨범과 재생 목록 하나를 나타내는 가장 흔한 칸입니다. 한 화면에 두 개 반이 보입니다.',
      props: [pick('art', 'Cover', covers.concat(Object.keys(LISTS).map((id) => [id, LISTS[id].title]))), text('name', 'Name'), text('sub', 'Subtitle')],
      variants: [{ art: 'hebrides', name: 'The Hebrides', sub: 'Felix Mendelssohn' }, { art: 'peergynt', name: 'Peer Gynt Suite No. 1', sub: 'Edvard Grieg' }, { art: 'wtc', name: 'Well-Tempered Clavier I', sub: 'Kimiko Ishizaka' }],
      spec: [['너비', '147.6'], ['모서리', '9'], ['칸 사이', '12'], ['글', '13 Regular, 줄 17']],
      where: [['홈', 'home'], ['보관함', 'library'], ['보관함 › 앨범', 'page:albums']],
      swift: () => `VStack(alignment: .leading, spacing: 0) {
    Image(album.cover).resizable().scaledToFill()
        .frame(width: 147.6, height: 147.6)
        .clipShape(.rect(cornerRadius: 9))
        .padding(.bottom, 7)
    Text(album.title)
    Text(album.artist).foregroundStyle(.secondary)
}
.font(.system(size: 13))
.lineLimit(1)`,
    },
    {
      tag: 'music-live', name: 'Station', ko: '방송국 칸', at: 'page', size: [188, 146],
      about: '누르면 바로 소리가 나는 방송국입니다. 다른 칸과 달리 옆으로 넓습니다.',
      props: [pick('img', 'Image', [['live-dawn', 'Morning'], ['live-storm', 'Storm'], ['live-dance', 'Dance']]), text('name', 'Name')],
      variants: [{ img: 'live-dawn', name: 'Listen Now' }, { img: 'live-storm', name: 'Listen Now' }, { img: 'live-dance', name: 'Listen Now' }],
      spec: [['그림', '147.6 × 83'], ['모서리', '9'], ['글', '13 Regular']],
      where: [['라디오', 'radio'], ['둘러보기', 'new']],
      swift: () => `Button { player.play(station) } label: {
    VStack(alignment: .leading, spacing: 6) {
        Image(station.artwork).resizable().aspectRatio(16 / 9, contentMode: .fill)
            .clipShape(.rect(cornerRadius: 9))
        Text("Listen Now").font(.system(size: 13))
    }
}`,
    },
    {
      tag: 'music-song', name: 'Song Row', ko: '노래 줄', at: 'page', size: [375, 84],
      about: '노래 한 곡입니다. 재생 중이면 커버 위에서 막대가 움직이고, 멈추면 막대도 멈춥니다.',
      props: [pick('art', 'Cover', covers), text('name', 'Name'), text('artist', 'Artist'), pick('playing', 'Playing', [['', 'Off'], ['on', 'On'], ['paused', 'Paused']]), flag('mark', 'Downloaded'), BG],
      variants: [
        { art: 'preludes', name: 'Prelude No. 15, “Raindrop”', artist: 'Frédéric Chopin', first: true },
        { art: 'preludes', name: 'Prelude No. 15, “Raindrop”', artist: 'Frédéric Chopin', playing: 'on', mark: true, first: true },
        { art: 'mavlast', name: 'The Moldau', artist: 'Bedřich Smetana', first: true, bg: 'blue' },
        { art: 'mavlast', name: 'The Moldau', artist: 'Bedřich Smetana', playing: 'on', first: true, bg: 'olive' },
      ],
      spec: [['높이', '56'], ['커버', '48 × 48, 모서리 6'], ['제목', '16 Regular'], ['가수', '13 Regular'], ['글 왼쪽', '80.4']],
      where: [['재생 목록', 'list:quiet'], ['둘러보기', 'new'], ['보관함 › 노래', 'page:songs']],
      swift: () => `HStack(spacing: 12) {
    Cover(song).frame(width: 48, height: 48)
        .overlay { if player.isCurrent(song) { Equalizer(isMoving: player.isPlaying) } }
    VStack(alignment: .leading) {
        Text(song.title).font(.system(size: 16))
        Text(song.artist).font(.system(size: 13)).foregroundStyle(.secondary)
    }
    Spacer()
    SongMenu(song)
}
.frame(height: 56)`,
    },
    {
      tag: 'music-episode', name: 'Episode Row', ko: '방송 줄', at: 'page', size: [347, 142],
      about: '지난 방송 하나입니다. 제목은 두 줄까지 보여 줍니다.',
      props: [pick('art', 'Cover', covers), text('kicker', 'Show'), text('name', 'Name'), text('text', 'Text')],
      variants: EPISODES.slice(1, 3).map((e) => ({ art: e.art, kicker: e.eyebrow, name: e.title, text: e.text })),
      spec: [['높이', '117.6'], ['커버', '102 × 102, 모서리 7'], ['제목', '15 Regular, 두 줄']],
      where: [['라디오', 'radio']],
      swift: () => `HStack(spacing: 12) {
    Cover(episode).frame(width: 102, height: 102)
    EpisodeLabel(episode).lineLimit(2)
    Spacer()
    EpisodeMenu(episode)
}`,
    },
    {
      tag: 'music-tile', name: 'Genre Tile', ko: '장르 칸', at: 'page', size: [201, 131],
      about: '검색 화면을 채우는 장르입니다. 그림을 칸 색 하나로 물들여 여럿이 모여도 어지럽지 않습니다.',
      props: [pick('genre', 'Genre', GENRES.map((g) => [g.id, g.title])), text('name', 'Name')],
      variants: GENRES.slice(0, 4).map((g) => ({ genre: g.id, name: g.title, color: g.tint })),
      spec: [['크기', '161.5 × 91'], ['모서리', '11'], ['칸 사이', '12'], ['글', '17 Semibold']],
      where: [['검색', 'search']],
      swift: () => `LazyVGrid(columns: [.init(spacing: 12), .init()], spacing: 12) {
    ForEach(genres) { genre in
        Image(genre.artwork).resizable().frame(height: 91)
            .overlay(alignment: .bottomLeading) { Text(genre.name).bold().padding(12) }
            .clipShape(.rect(cornerRadius: 11))
    }
}`,
    },
    {
      tag: 'music-actions', name: 'Actions', ko: '재생 버튼 줄', at: 'page', size: [375, 100],
      about: '재생 목록과 앨범의 가운데에 놓입니다. 유리가 아니라 꽉 찬 색이라, 가장 먼저 눈에 들어옵니다.',
      props: [flag('playing', 'Playing'), flag('shuffled', 'Shuffled'), flag('saved', 'Saved'), BG],
      variants: [{ bg: 'blue' }, { playing: true, shuffled: true, saved: true, bg: 'blue' }, { bg: 'sand' }],
      spec: [['가운데', '160 × 48'], ['양옆', '48 × 48'], ['사이', '14.5'], ['글', '17 Semibold']],
      where: [['재생 목록', 'list:quiet'], ['앨범', 'album:goldberg'], ['장르', 'genre:piano']],
      swift: () => `HStack(spacing: 14.5) {
    Button("Shuffle", systemImage: "shuffle") { }.buttonBorderShape(.circle)
    Button("Play", systemImage: "play.fill") { }.frame(width: 160)
    Button("Add", systemImage: "plus") { }.buttonBorderShape(.circle)
}
.buttonStyle(.borderedProminent)
.controlSize(.large)`,
    },
  ];

  const HANDLES = '<i></i><i></i><i></i><i></i>';
  const DIAMOND = '<svg class="dia" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2l2.7 2.7L8 6.6 5.3 3.9zM8 9.4l2.7 2.7L8 14.8l-2.7-2.7zM3.9 5.3L6.6 8l-2.7 2.7L1.2 8zM12.1 5.3L14.8 8l-2.7 2.7L9.4 8z" fill="currentColor"/></svg>';

  /* =====================================================================
     변형 하나: 화면 조각 + 살아 있는 컴포넌트 + 선택 상자
     ===================================================================== */
  class Variant {
    constructor(set, props) {
      this.set = set;
      this.first = Object.assign({}, props);
      this.props = Object.assign({}, props);
      const [w, h] = set.size;
      this.el = make(`<figure class="var" style="--w:${w}px;--h:${h}px"><figcaption></figcaption><div class="var__box"><div class="mapp var__stage var__stage--${set.at}" data-kit data-glass-root><div class="mapp__fit"></div><div class="${set.at === 'bars' ? 'mapp__bars' : 'var__slot'}"></div></div><div class="sel" hidden><b></b>${HANDLES}</div><svg class="red" aria-hidden="true" hidden></svg></div></figure>`);
      this.box = this.el.querySelector('.var__box');
      this.stage = this.el.querySelector('.mapp');
      this.fit = this.stage.firstElementChild;
      this.slot = this.stage.lastElementChild;
      this.sel = this.el.querySelector('.sel');
      this.red = this.el.querySelector('.red');
      this.scene();
      this.item = document.createElement(set.tag);
      this.write();
      this.slot.appendChild(this.item);
      this.caption();
      this.wire();
      new ResizeObserver(() => this.outline()).observe(this.item);
    }
    get bg() { return this.props.bg || 'white'; }
    scene() {
      paint(this.stage, this.bg);
      this.fit.innerHTML = `<div class="mscreen" data-glass-behind>${this.set.scene ? SCENES[this.set.scene](this.bg) : ''}</div>`;
      this.fit.inert = true;
    }
    write() {
      for (const [k, v] of Object.entries(this.props)) {
        if (k === 'bg') continue;
        if (v === true) this.item.setAttribute(k, '');
        else if (v === false || v == null || v === '') this.item.removeAttribute(k);
        else this.item.setAttribute(k, v);
      }
      if (this.set.tag === 'music-search-field') this.item.toggleAttribute('filled', !!this.props.value);
      if (this.set.tag === 'music-tile') this.item.setAttribute('color', (GENRES.find((g) => g.id === this.props.genre) || {}).tint);
      if (this.set.at === 'bars') this.stage.classList.toggle('is-mini', this.props.placement === 'inline');
    }
    /** 속성을 바꿉니다. 패널에서 바꾸든 컴포넌트를 직접 눌러 바꾸든 모두 이리로 옵니다. */
    put(key, value) {
      if (this.props[key] === value) return;
      this.props[key] = value;
      if (key === 'bg') {
        this.scene();
        Kit.retone(this.stage);
        Kit.remirror(this.stage);
      }
      this.write();
      this.caption();
      this.outline();
      if (this.onchange) this.onchange(this);
    }
    get changed() { return Object.keys(this.props).some((k) => (this.props[k] || '') !== (this.first[k] || '')); }
    reset() { this.set.props.forEach((p) => this.put(p.key, this.first[p.key])); }

    label(p) {
      const v = this.props[p.key];
      if (p.type === 'bg') return LOOKS[this.bg].name;
      if (p.type === 'flag') return v ? 'On' : 'Off';
      if (p.type === 'pick') return (p.of.find(([k]) => k === (v || '')) || p.of[0])[1];
      return v || '';
    }
    caption() {
      const show = this.set.props.filter((p) => p.type !== 'text' && !['art', 'panel', 'icons', 'img'].includes(p.key));
      this.el.querySelector('figcaption').textContent = this.set.cap ? this.set.cap(this.props) : show.map((p) => `${p.name}=${this.label(p)}`).join(', ') || this.props.name || 'Default';
    }
    code() {
      const p = Object.assign({}, this.props);
      delete p.bg;
      delete p.first;
      return `<${this.set.tag}${attrs(p).replace(/&quot;/g, '&quot;')}></${this.set.tag}>`;
    }

    // 컴포넌트를 직접 쓰면 속성이 따라 바뀝니다
    wire() {
      const it = this.item;
      it.addEventListener('tab-select', (e) => this.put('selected', e.detail.id));
      it.addEventListener('tab-expand', () => this.put('state', 'regular'));
      it.addEventListener('player-toggle', () => this.put('playing', !this.props.playing));
      it.addEventListener('player-next', () => {
        const ids = Object.keys(TRACKS);
        const t = TRACKS[ids[(ids.findIndex((k) => TRACKS[k].short === this.props.song) + 1) % ids.length]];
        this.put('song', t.short);
        this.put('artist', t.artist);
        this.put('art', t.album);
      });
      it.addEventListener('input', (e) => {
        this.props.value = e.target.value;
        it.toggleAttribute('filled', !!e.target.value);
        this.caption();
        if (this.onchange) this.onchange(this);
      });
      it.addEventListener('click', (e) => {
        const act = (e.target.closest('[data-act]') || { dataset: {} }).dataset.act;
        if (this.set.tag === 'music-actions' && act) this.put({ play: 'playing', shuffle: 'shuffled', save: 'saved' }[act], !this.props[{ play: 'playing', shuffle: 'shuffled', save: 'saved' }[act]]);
        if (this.set.tag === 'music-song' && act !== 'menu') this.put('playing', this.props.playing === 'on' ? 'paused' : 'on');
        if (act === 'clear') this.put('value', '');
      });
    }

    rect() {
      let x = 0;
      let y = 0;
      for (let n = this.item; n && n !== this.box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      return { x, y, w: this.item.offsetWidth, h: this.item.offsetHeight };
    }
    outline() {
      if (this.sel.hidden) return;
      const r = this.rect();
      Object.assign(this.sel.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      const n = (v) => +v.toFixed(1);
      const box = this.item.getBoundingClientRect();
      const mini = this.set.tag === 'glass-tab-bar' && this.props.state === 'minimized';
      this.sel.firstElementChild.textContent = mini ? '48 + 48' : `${n(box.width)} × ${n(box.height)}`;
      this.rule(r);
    }
    // 치수선: 화면 조각의 가장자리까지 떨어진 거리
    rule(r) {
      const { box, red } = this;
      const W = box.clientWidth;
      const H = box.clientHeight;
      red.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const mini = this.set.tag === 'glass-tab-bar' && this.props.state === 'minimized';
      const line = (x1, y1, x2, y2, v) => {
        const d = Math.hypot(x2 - x1, y2 - y1);
        if (d < 6) return '';
        const flat = y1 === y2;
        const s = String(+(v || d).toFixed(1));
        const w = s.length * 6 + 8;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const cap = flat ? `M${x1} ${y1 - 3}v6M${x2} ${y2 - 3}v6` : `M${x1 - 3} ${y1}h6M${x2 - 3} ${y2}h6`;
        const [tx, ty] = flat ? [mx, my - 11] : [mx + w / 2 + 5, my];
        return `<path d="M${x1} ${y1}L${x2} ${y2}${cap}"/><rect x="${tx - w / 2}" y="${ty - 7}" width="${w}" height="14" rx="3"/><text x="${tx}" y="${ty + 3.6}">${s}</text>`;
      };
      let out = '';
      if (this.set.at === 'bars') {
        const cy = r.y + r.h / 2;
        const inset = mini ? 7 : 0;
        out += line(0, cy, r.x + inset, cy) + line(r.x + r.w - inset, cy, W, cy) + line(r.x + r.w * 0.36, r.y + r.h - inset, r.x + r.w * 0.36, H, this.set.tag === 'glass-mini-player' ? (this.props.placement === 'inline' ? 28 : 91) : 0);
      } else {
        out += line(r.x, r.y - 7, r.x + r.w, r.y - 7) + line(r.x + r.w + 7, r.y, r.x + r.w + 7, r.y + r.h);
      }
      red.innerHTML = out;
    }
    select(on) {
      this.el.classList.toggle('is-selected', on);
      this.sel.hidden = !on;
      if (on) this.outline();
    }
  }

  /* =====================================================================
     속성 패널
     ===================================================================== */
  const glassSpec = (set) => {
    const s = Kit.SPEC[set.glass];
    if (!s) return [];
    return [['맨 가장자리에서 밀리는 거리', String(s.refraction / 2)], ['굴절이 일어나는 폭', String(s.bezel)], ['번짐', String(s.wide)], ['테두리 빛', '위아래 0.6'], ['그림자', '4 아래로 16 번짐, 3%']];
  };
  const list = (rows) => `<dl class="spec">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  let uid = 0;

  function control(v, p) {
    const id = 'p' + ++uid;
    const val = v.props[p.key];
    if (p.type === 'bg') {
      return `<div class="prop"><span class="prop__name" id="${id}">${p.name}</span><div class="looks" role="group" aria-labelledby="${id}">${Object.entries(LOOKS).map(([k, l]) => `<button type="button" data-key="bg" data-val="${k}" aria-pressed="${k === v.bg}" aria-label="${l.name}" style="--c:${l.swatch}"></button>`).join('')}</div></div>`;
    }
    if (p.type === 'flag') return `<div class="prop"><span class="prop__name" id="${id}">${p.name}</span><button class="switch switch--sm" type="button" role="switch" aria-labelledby="${id}" aria-checked="${!!val}" data-key="${p.key}"><span class="switch__thumb"></span></button></div>`;
    if (p.type === 'text') return `<div class="prop"><label class="prop__name" for="${id}">${p.name}</label><input class="field" id="${id}" data-key="${p.key}" value="${esc(val || '')}" autocomplete="off" spellcheck="false"></div>`;
    if (p.of.length <= 3 && p.of.every(([, n]) => n.length < 12)) {
      return `<div class="prop"><span class="prop__name" id="${id}">${p.name}</span><div class="pick" role="group" aria-labelledby="${id}">${p.of.map(([k, n]) => `<button type="button" data-key="${p.key}" data-val="${esc(k)}" aria-pressed="${k === (val || '')}">${esc(n)}</button>`).join('')}</div></div>`;
    }
    return `<div class="prop"><label class="prop__name" for="${id}">${p.name}</label><span class="select"><select id="${id}" data-key="${p.key}">${p.of.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></span></div>`;
  }

  /** 고른 변형의 속성 · 치수 · 코드를 그립니다.
      fold: 좁은 화면에서는 치수와 코드를 접어 둡니다   brief: 속성과 코드만 보입니다 */
  function inspect(box, v, { fold = false, brief = false, run } = {}) {
    const { set } = v;
    let lang = box.dataset.lang || 'html';
    const part = (name, body, extra = '') => (fold && !brief
      ? `<details class="insp__part"><summary>${name}</summary>${body}</details>`
      : `<section class="insp__part"><h3>${name}${extra}</h3>${body}</section>`);
    box.innerHTML =
      (fold && !brief ? '' : `<header class="insp__head"><h2>${DIAMOND}${set.name}</h2><code>${set.tag}</code><p>${set.about}</p></header>`) +
      `<section class="insp__part insp__part--props"><h3>속성<button class="insp__reset" type="button" data-do="reset"${v.changed ? '' : ' hidden'}>되돌리기</button></h3>${set.props.map((p) => control(v, p)).join('')}</section>` +
      (brief ? '' : part('치수', list(set.spec)) + (Kit.SPEC[set.glass] ? part('유리', list(glassSpec(set))) : '')) +
      part('코드', `<div class="code-tabs"><div class="pick" role="group" aria-label="언어"><button type="button" data-lang="html" aria-pressed="${lang === 'html'}">HTML</button><button type="button" data-lang="swift" aria-pressed="${lang === 'swift'}">SwiftUI</button></div><button class="insp__copy" type="button" data-do="copy">복사</button></div><pre class="insp__code" tabindex="0"><code></code></pre>`) +
      (brief ? '' : `<section class="insp__part"><h3>쓰이는 곳</h3><div class="where">${set.where.map(([n, ref]) => `<button type="button" data-run="${esc(ref)}">${esc(n)}</button>`).join('')}</div></section>`);
    const code = box.querySelector('.insp__code code');
    const showCode = () => { code.textContent = lang === 'html' ? v.code() : set.swift(v.props); };
    showCode();
    v.onchange = () => {
      showCode();
      box.querySelector('[data-do="reset"]').hidden = !v.changed;
      set.props.forEach((p) => {
        const val = v.props[p.key];
        if (p.type === 'text') { const n = box.querySelector(`input[data-key="${p.key}"]`); if (n && n !== document.activeElement) n.value = val || ''; }
        if (p.type === 'flag') box.querySelector(`[role="switch"][data-key="${p.key}"]`).setAttribute('aria-checked', String(!!val));
        const sel = box.querySelector(`select[data-key="${p.key}"]`);
        if (sel) sel.value = val;
        box.querySelectorAll(`button[data-val][data-key="${p.key}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === (p.type === 'bg' ? v.bg : val || ''))));
      });
    };
    box.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.val != null) v.put(b.dataset.key, b.dataset.val);
      else if (b.getAttribute('role') === 'switch') v.put(b.dataset.key, !v.props[b.dataset.key]);
      else if (b.dataset.do === 'reset') { v.reset(); inspect(box, v, { fold, brief, run }); }
      else if (b.dataset.lang) {
        lang = box.dataset.lang = b.dataset.lang;
        box.querySelectorAll('[data-lang]').forEach((n) => { if (n !== box) n.setAttribute('aria-pressed', String(n.dataset.lang === lang)); });
        showCode();
      } else if (b.dataset.do === 'copy') copy(code.textContent, b);
      else if (b.dataset.run && run) run(b.dataset.run, set);
    };
    box.oninput = (e) => {
      const k = e.target.dataset.key;
      if (k) v.put(k, e.target.value);
    };
  }
  async function copy(text, btn) {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const t = make('<textarea style="position:fixed;opacity:0"></textarea>');
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      t.remove();
    }
    btn.textContent = ok ? '복사했습니다' : '복사하지 못했습니다';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = '복사'; }, 1600);
  }

  /* =====================================================================
     기초: 색 · 글자 · 간격 · 아이콘
     ===================================================================== */
  const COLORS = [['글자', '#000000'], ['흐린 글자', '#85858a'], ['강조', '#0a84ff'], ['회색 칸', '#eeeeef'], ['Quiet Piano', LISTS.quiet.tint], ['Paris, After Dark', LISTS.cabaret.tint], ['Strings, Unplugged', LISTS.strings.tint], ['The Hebrides', ALBUMS.hebrides.tint]];
  const TYPES = [['큰 제목', 'Library', 34, 41, 700], ['섹션 제목', 'Recently Played', 20, 28, 700], ['소개 카드', 'The Hebrides', 20, 24, 400], ['버튼 · 메뉴', 'Go to Album', 17, 22, 400], ['노래 제목', 'Morning Mood', 16, 21, 400], ['방송 제목', 'Inside Fingal’s Cave', 15, 20, 400], ['칸 이름', 'Quiet Piano', 13, 17, 400], ['작은 머리글', 'SEA & STORM', 11, 14, 600], ['탭 이름', 'Library', 10, 12, 500]];
  const SPACES = [['화면 옆 여백', 20], ['칸 사이', 12], ['섹션 위', 30], ['탭 막대 옆 · 아래', 21], ['접힌 막대 옆 · 아래', 28], ['위쪽 버튼 옆', 16]];
  const FOUND = [
    { id: 'colors', ko: '색', name: 'Colors', html: () => `<div class="found swat">${COLORS.map(([n, c]) => `<div><i style="background:${c}"></i><b>${n}</b><code>${c.toUpperCase()}</code></div>`).join('')}</div>` },
    { id: 'type', ko: '글자', name: 'Type', html: () => `<div class="found types" data-kit>${TYPES.map(([n, s, z, l, w]) => `<div><span style="font-size:${z}px;line-height:${l}px;font-weight:${w}">${s}</span><small>${n}<code>${z} / ${l} · ${{ 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold' }[w]}</code></small></div>`).join('')}</div>` },
    { id: 'space', ko: '간격', name: 'Spacing', html: () => `<div class="found spaces">${SPACES.map(([n, v]) => `<div><i style="width:${v}px"></i><b>${v}</b><span>${n}</span></div>`).join('')}</div>` },
    { id: 'icons', ko: '아이콘', name: 'Icons', html: () => `<div class="found icons" data-kit>${Object.keys(Kit.ICONS).map((n) => `<button type="button" data-icon="${n}" aria-label="${n} 이름 복사">${icon(n)}<span>${n}</span></button>`).join('')}</div>` },
  ];

  /* =====================================================================
     시트 전체
     ===================================================================== */
  class SheetView {
    constructor(root) {
      this.root = root;
      this.wide = matchMedia('(min-width: 1100px)');
      const group = (name, items) => `<h3>${name}</h3><ul>${items.map((s) => `<li><a href="#${s.tag || s.id}">${s.tag ? DIAMOND : ''}<span>${s.name}</span><small>${s.ko}</small></a></li>`).join('')}</ul>`;
      const glass = SETS.filter((s) => s.glass);
      const plain = SETS.filter((s) => !s.glass);
      root.innerHTML = `
        <header class="sheet__bar"><h1>Music Glass Kit</h1><p>컴포넌트 ${SETS.length}개 · 아이콘 ${Object.keys(Kit.ICONS).length}개</p>
          <button class="tool" type="button" data-do="rule" aria-pressed="false">치수선</button><button class="tool tool--run" type="button" data-do="run"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6v8.8a.5.5 0 0 0 .77.42l6.7-4.4a.5.5 0 0 0 0-.84l-6.7-4.4A.5.5 0 0 0 3 1.6z" fill="currentColor"/></svg>실행</button></header>
        <nav class="side" aria-label="컴포넌트 목록">${group('조작 층 · 유리', glass)}${group('내용 층', plain)}${group('기초', FOUND)}</nav>
        <div class="canvas"></div>
        <aside class="insp" aria-label="속성"></aside>`;
      this.canvas = root.querySelector('.canvas');
      this.panel = root.querySelector('.insp');
      this.side = root.querySelector('.side');
      this.sets = SETS.map((s) => this.buildSet(s));
      FOUND.forEach((f) => this.canvas.appendChild(make(`<section class="set set--found" id="${f.id}"><header class="set__head"><h2>${f.name}</h2><span>${f.ko}</span></header>${f.html()}</section>`)));
      this.bind();
      this.select(this.sets[0].vars[0]);
      this.layout();
      this.wide.addEventListener('change', () => this.layout());
    }

    buildSet(set) {
      const el = make(`<section class="set" id="${set.tag}"><header class="set__head"><h2>${DIAMOND}${set.name}</h2><span>${set.ko}</span><p>${set.about}</p></header><div class="set__frame"></div><div class="set__insp insp insp--fold"></div></section>`);
      const frame = el.querySelector('.set__frame');
      this.canvas.appendChild(el);
      const it = { set, el, vars: [], insp: el.querySelector('.set__insp') };
      set.variants.forEach((p) => {
        // 화면에 붙인 뒤에 컴포넌트를 넣어야 유리가 제 크기를 잽니다
        const v = new Variant(set, p);
        frame.appendChild(v.el);
        v.el.addEventListener('pointerdown', () => this.select(v), true);
        v.el.addEventListener('focusin', () => this.select(v));
        it.vars.push(v);
      });
      return it;
    }

    select(v) {
      if (this.current === v) return;
      const it = this.sets.find((s) => s.vars.includes(v)) || this.sets[0];
      if (this.current) this.current.select(false);
      this.current = v;
      it.now = v;
      v.select(true);
      if (this.wide.matches) inspect(this.panel, v, { run: (ref, set) => this.run(ref, set) });
      else inspect(it.insp, v, { fold: true, run: (ref, set) => this.run(ref, set) });
    }
    // 넓은 화면은 오른쪽 패널 하나, 좁은 화면은 세트마다 바로 아래에
    layout() {
      const wide = this.wide.matches;
      this.sets.forEach((it) => {
        it.insp.innerHTML = '';
        if (!wide) inspect(it.insp, it.now || it.vars[0], { fold: true, run: (ref, set) => this.run(ref, set) });
      });
      if (wide) inspect(this.panel, this.current, { run: (ref, set) => this.run(ref, set) });
      else this.panel.innerHTML = '';
      this.current.outline();
    }

    bind() {
      const { root } = this;
      root.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.do === 'rule') {
          const on = root.classList.toggle('is-ruled');
          b.setAttribute('aria-pressed', String(on));
          root.querySelectorAll('.red').forEach((n) => { n.toggleAttribute('hidden', !on); });
        }
        if (b.dataset.do === 'run') this.run(this.current.set.where[0][1], this.current.set);
        if (b.dataset.icon) copy(b.dataset.icon, b.querySelector('span'));
        if (b.dataset.icon) { clearTimeout(b._n); b._n = setTimeout(() => { b.querySelector('span').textContent = b.dataset.icon; }, 1700); }
      });
      // 캔버스를 넘기면 왼쪽 목록이 따라옵니다
      const links = new Map(Array.from(this.side.querySelectorAll('a')).map((a) => [a.getAttribute('href').slice(1), a]));
      const mark = (id) => links.forEach((a, k) => {
        const on = k === id;
        if (on === a.classList.contains('is-on')) return;
        a.classList.toggle('is-on', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          const s = this.side;
          if (this.wide.matches) { if (a.offsetTop < s.scrollTop + 40 || a.offsetTop > s.scrollTop + s.clientHeight - 60) s.scrollTop = a.offsetTop - s.clientHeight / 2; }
          else s.scrollLeft = a.offsetLeft - (s.clientWidth - a.offsetWidth) / 2;
        } else a.removeAttribute('aria-current');
      });
      const seen = new Map();
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null));
        const first = Array.from(this.canvas.children).find((n) => seen.get(n.id) != null);
        if (!first) return;
        mark(first.id);
        const it = this.sets.find((s) => s.el === first);
        if (it && this.wide.matches && !it.vars.includes(this.current) && performance.now() > (this._quiet || 0)) this.select(it.now || it.vars[0]);
      }, { rootMargin: '-120px 0px -55% 0px' });
      Array.from(this.canvas.children).forEach((n) => io.observe(n));
      this.side.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        const it = a && this.sets.find((s) => '#' + s.set.tag === a.getAttribute('href'));
        this._quiet = performance.now() + 1500;   // 미끄러져 가는 동안 지나치는 세트를 고르지 않습니다
        if (it) this.select(it.now || it.vars[0]);
      });
      const jump = () => {
        const it = this.sets.find((s) => '#' + s.set.tag === location.hash);
        if (it) this.select(it.now || it.vars[0]);
      };
      window.addEventListener('hashchange', jump);
      setTimeout(jump);
    }

    /* ---------- 실행: 3D 휴대폰에서 이 컴포넌트가 쓰이는 화면을 엽니다 ---------- */
    run(ref, set) {
      if (!this.play) {
        this.play = make('<dialog class="run" aria-label="실행"><header><p></p><button type="button" aria-label="닫기">' + icon('close') + '</button></header><div class="run__stage"></div><p class="run__hint">몸체를 끌면 돌아갑니다. <a href="music.html">전체 화면으로 쓰기 ›</a></p></dialog>');
        this.root.appendChild(this.play);
        this.play.querySelector('button').addEventListener('click', () => this.play.close());
        this.play.addEventListener('click', (e) => { if (e.target === this.play) this.play.close(); });
        this.play.addEventListener('close', () => { if (this.phone) { this.phone.app.pause(); this.phone.setActive(false); } });
      }
      this.play.querySelector('header p').innerHTML = `${DIAMOND}<b>${set.name}</b> ${set.ko}`;
      if (!this.play.open) this.play.showModal();
      if (!this.phone) {
        const zoom = 1.24;
        this.phone = global.Phone3D.mount(this.play.querySelector('.run__stage'), { eager: true, idle: { yaw: 0, pitch: 0, zoom }, front: { zoom } });
        this.phone.host.addEventListener('phone-ready', () => { this.phone.pose({ yaw: -26, pitch: 4 }, true); this.phone.pose({ yaw: 0, pitch: 0 }); });
      }
      const { phone } = this;
      phone.setActive(true);
      setTimeout(() => {
        phone.app.reset(ref in { home: 1, new: 1, radio: 1, library: 1, search: 1 } ? ref : set.tag.startsWith('glass') ? 'home' : 'library');
        phone.app.go(ref);
        setTimeout(() => this.point(set), 700);
      }, 250);
    }
    // 화면 속에서 그 컴포넌트를 찾아 테두리를 잠깐 보여 줍니다
    point(set) {
      const { app } = this.phone;
      app.el.querySelectorAll('.hl').forEach((n) => n.remove());
      const box = app.el;
      const hits = Array.from(box.querySelectorAll(set.tag)).filter((n) => !n.closest('.lg-mirror, .nowp, [hidden]') && n.offsetWidth);
      if (set.tag === 'glass-menu') {
        const more = box.querySelector('.mapp__nav glass-button[icon="more"] button, .mscreen:not([hidden]) music-song .dots');
        if (more) more.click();
        return;
      }
      const seen = (n) => {
        let x = 0;
        let y = 0;
        for (let p = n; p && p !== box; p = p.offsetParent) { x += p.offsetLeft - (p === n ? 0 : p.scrollLeft); y += p.offsetTop - (p === n ? 0 : p.scrollTop); }
        return { x, y, w: n.offsetWidth, h: n.offsetHeight };
      };
      hits.map(seen).filter((r) => r.x < 370 && r.y < 800 && r.x + r.w > 5).slice(0, 8).forEach((r) => {
        const h = make('<i class="hl"></i>');
        Object.assign(h.style, { left: r.x - 3 + 'px', top: r.y - 3 + 'px', width: r.w + 6 + 'px', height: r.h + 6 + 'px', borderRadius: set.glass ? '36px' : '14px' });
        box.appendChild(h);
        setTimeout(() => h.remove(), 2200);
      });
    }
  }

  global.Sheet = { SETS, LOOKS, SCENES, Variant, inspect, paint, DIAMOND, mount: (el) => new SheetView(el) };
})(window);
