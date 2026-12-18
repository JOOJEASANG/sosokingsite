// Combat, rendering and match history all resolve the same venue ID.
export const venues = Object.freeze({
  seoul: {
    id: 'seoul',
    name: '서울 루프탑',
    number: '01',
    image: 'seoul.webp',
    tag: '링 아웃',
    tip: '넓은 옥상에서 거리를 벌리고 경계선 밖으로 밀어내세요.',
    edge: 5.4,
    wall: false,
    color: '#72dfff',
    rim: 0x43c8ff,
    base: 0x0d162a,
  },
  dojo: {
    id: 'dojo',
    name: '단풍 도장',
    number: '02',
    image: 'maple.webp',
    tag: '벽 반동',
    tip: '링 아웃이 없습니다. 벽에 튕긴 상대에게 S로 추가타를 넣으세요.',
    edge: 5.15,
    wall: true,
    color: '#ffc782',
    rim: 0xe99b42,
    base: 0x341e20,
  },
  port: {
    id: 'port',
    name: '부산 부두',
    number: '03',
    image: 'harbor.webp',
    tag: '좁은 링',
    tip: '발판이 좁습니다. 중앙을 선점하고 잡기와 밀어내기를 노리세요.',
    edge: 4.35,
    wall: false,
    color: '#64ffcf',
    rim: 0x6bffea,
    base: 0x051d25,
  },
});
export const venueList = Object.values(venues);
export const venueFor = (id) => (typeof id === 'string' && Object.hasOwn(venues, id) ? venues[id] : venues.seoul);
