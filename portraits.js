// Ad/cins kataloqu həm yeni sifarişlər, həm də köhnə save-lər üçün ortaqdır.
export const PEOPLE = [
  ['Leyla','qadın',26], ['Nərmin','qadın',62], ['Orxan','kişi',22], ['Aysel','qadın',32],
  ['Kamran','kişi',48], ['Günay','qadın',21], ['Rəşad','kişi',67], ['Səbinə','qadın',45],
  ['Tural','kişi',35], ['Nigar','qadın',55], ['Fərid','kişi',28], ['Lalə','qadın',38],
  ['Elvin','kişi',19], ['Aytən','qadın',70], ['Murad','kişi',31], ['Zəhra','qadın',24],
].map(([name, gender, age]) => ({name, gender, age}));
export function appearance({name}) {
  const person = PEOPLE.find(p => p.name === name) || {name, gender:'kişi', age:35};
  let seed = 2166136261;
  for (const ch of `${person.name}:${person.gender}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  return {...person, seed, hair: person.age >= 55 ? '#b6b2a6' : ['#382b29','#704731','#292d33','#a76d38'][seed % 4],
    skin: ['#f0bd94','#dca17a','#bf825e'][seed % 3], shirt: ['#497e73','#986b9d','#b96f50','#597aa4','#b18b43'][seed % 5]};
}
export function portrait(order) {
  const p = appearance(order), female = p.gender === 'qadın';
  const long = female && p.seed % 3 !== 0;
  const glasses = p.age >= 55 || p.seed % 5 === 0;
  return `<svg class="portrait" viewBox="0 0 80 104" role="img" aria-label="${p.gender}, ${p.age} yaş"><rect x="1" y="1" width="78" height="102" rx="36" fill="#e6dfbf"/>
    ${long ? `<path d="M15 68V32Q15 6 40 9Q67 8 66 38V75Z" fill="${p.hair}"/>` : ''}
    <path d="M5 104Q7 73 28 72H52Q74 74 76 104" fill="${p.shirt}"/>
    <path d="M33 61h14v17l-7 8-7-8" fill="${p.skin}"/>
    ${p.seed % 2 ? '<path d="m27 74 13 12-9 9-9-17m31-4L40 86l9 9 9-17" fill="#fff2d8"/>' : '<path d="M26 75q14 18 28 0" fill="none" stroke="#e4d4b8" stroke-width="4"/>'}
    <ellipse cx="19" cy="45" rx="4" ry="7" fill="${p.skin}"/><ellipse cx="61" cy="45" rx="4" ry="7" fill="${p.skin}"/>
    <ellipse cx="40" cy="43" rx="21" ry="27" fill="${p.skin}"/>
    <path d="${p.seed % 2 ? 'M18 39Q13 10 39 11Q65 8 63 36L56 29 52 21Q34 35 18 39' : 'M18 36Q15 10 40 12Q66 10 63 38L56 34 51 24Q36 30 23 27Z'}" fill="${p.hair}"/>
    <path d="M25 39h9m12 0h9" stroke="${p.hair}" stroke-width="2" stroke-linecap="round"/>
    <g fill="#3b302a"><ellipse cx="30" cy="45" rx="2" ry="2.7"/><ellipse cx="50" cy="45" rx="2" ry="2.7"/></g>
    <path d="m40 45-2 7h4M34 58q6 5 12-1" fill="none" stroke="#a2604c" stroke-width="1.6" stroke-linecap="round"/>
    ${!female && p.age > 30 && p.seed % 2 ? `<path d="M22 53q4 18 18 19 16-2 18-19l-8 10H31Z" fill="${p.hair}" opacity=".75"/>` : ''}
    ${female ? '<circle cx="19" cy="53" r="2.5" fill="#ffe19a"/><circle cx="61" cy="53" r="2.5" fill="#ffe19a"/>' : ''}
    ${p.age >= 55 ? '<path d="m24 51 7 2m18 0 7-2M29 35h5m12 0h5" stroke="#a87862" fill="none"/>' : ''}
    ${glasses ? '<g stroke="#52615d" stroke-width="2" fill="none"><rect x="22" y="40" width="15" height="12" rx="5"/><rect x="43" y="40" width="15" height="12" rx="5"/><path d="M37 44h6"/></g>' : ''}</svg>`;
}
