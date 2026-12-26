// Painted category emblems. Keep the lettering separate for narrow screens.
const art = {
  Buildings: `<path fill="#bb5136" d="M6 16 17 5l11 11v14H6z"/><path fill="#7e3726" d="M22 5h5v10h-5z"/>
   <path fill="#fff" d="M2 16 15 2q2-2 4 0l13 14-3 3L17 8 5 19Z"/>
   <path fill="#ffd579" d="M8 19h5v6H8zm13 0h5v6h-5zM15 12h4v4h-4z"/><path fill="#1e5747" d="M15 30v-8q2-4 4 0v8z"/>
   <path fill="white" d="M2 31q2-5 12-2h6q9-3 12 2z"/>`,
  Trees: `<path fill="#99542b" d="M14 25h6v7h-6z"/>
   <path fill="#328461" d="m17 2 8 10-3 1 7 8h-5l8 7q-15 4-30 0l8-7H5l7-8-3-1z"/>
   <path fill="white" d="M8 13 17 1l9 12-5-2-4 2-4-2zm-4 8 7-8-1 4 7 1 6-1 7 4-9-1-5 2-6-2zm-3 7 7-6-1 4 10 1 8-2 7 3-15 2z"/>
   <g fill="#ffc34f" stroke="none"><circle cx="16" cy="8" r="2"/><circle cx="21" cy="16" r="2"/><circle cx="12" cy="24" r="2"/></g>`,
  Paths: `<path fill="#f2bc77" d="M21 4C46 15 5 16 28 31H4C-2 15 36 15 17 4z"/>
   <path fill="#fff" d="M4 29C1 18 29 14 22 7 37 15 5 18 4 29"/>
   <path fill="#c98848" d="M8 3h3v17H8z"/><path fill="#d84b38" d="M2 5h13l4 4-4 4H2z"/><path fill="white" d="M1 6q1-6 15-2l2 3z"/>`,
  Water: `<path fill="#60b8db" d="M1 23Q3 14 15 14T33 23Q33 31 17 31T1 23Z"/>
   <path stroke="#eefaff" stroke-width="2" fill="none" d="M6 23q3-3 9 0t12-1m-17 5 10 1M18 4v13m-6-10 12 7m0-7-12 7m6-7-3-3m3 3 3-3m-3 10-3 3m3-3 3 3"/>`,
  Decor: `<path fill="#cd352e" d="M5 13h24v18H5z"/><path fill="#f85739" d="M3 10h28v7H3z"/>
   <path fill="#ffd365" d="M14 10Q3 9 7 3q4-4 10 6 8-11 11-5 2 6-9 6v21h-5z"/>
   <path fill="#bc3a2e" d="m14 8-5-4q-2 4 5 4m6 0 5-4q2 4-5 4"/><path fill="#fff" d="M4 10h9v2H4z"/>`,
  People: `<path fill="#d84338" d="M5 31q1-15 12-15t12 15z"/><circle cx="17" cy="14" r="9" fill="#ffd2a0"/>
   <path fill="#bd2934" d="M7 12Q8 0 18 3q8 0 9 9z"/><path fill="#fff" d="M6 9h22v5H6z"/><circle cx="18" cy="3" r="3" fill="white"/>
   <path fill="#46a57c" d="M8 20q9 3 18 0v5h-5v7h-5v-7H8z"/><path stroke-width="2" d="M14 16v1m6-1v1"/>`,
}
export function emblem(group) {
  return '<svg class="emblem" aria-hidden="true" viewBox="0 0 34 34" stroke="#42211d" stroke-width=".9" stroke-linejoin="round">' + art[group] + '</svg>'
}
