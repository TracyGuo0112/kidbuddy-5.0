export function categoryArtwork(kind, id) {
  const prefix = `catalog-${String(id).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const paint = (name) => `url(#${prefix}-${name})`;
  const artwork = {
    poetry: `
      <path d="M49 172Q43 204 74 208H182Q204 206 204 185V59H63Z" fill="${paint('paper')}"/>
      <path d="M58 55H186V186Q155 197 63 190Z" fill="#D79A29"/>
      <path d="M62 57H183V179Q136 190 62 181Z" fill="${paint('gold')}"/>
      ${[66, 84, 102, 120, 138, 156].map((x, index) => `<rect x="${x}" y="${58 + index % 2 * 3}" width="16" height="125" rx="6" fill="${paint('bamboo')}"/><path d="M${x + 3} 66V171" stroke="#FFF2AE" stroke-width="2" stroke-linecap="round" opacity=".75"/>`).join('')}
      <path d="M61 87H180M61 156H180" fill="none" stroke="#AC7525" stroke-width="5"/>
      <path d="M61 85H180M61 154H180" fill="none" stroke="#FFD678" stroke-width="2"/>
      <path d="M79 108H88M79 123H87M112 108H123M112 123H121M146 108H157M146 123H153" stroke="#B88531" stroke-width="4" stroke-linecap="round" opacity=".5"/>
      <rect x="43" y="46" width="25" height="145" rx="12.5" fill="${paint('gold')}"/>
      <ellipse cx="55.5" cy="48" rx="12.5" ry="7" fill="#FFEDA3"/>
      <ellipse cx="55.5" cy="48" rx="5.5" ry="3" fill="#DFAB44"/>
      <path d="M73 190H188Q190 203 176 205H75Q61 205 61 194Q61 184 71 182" fill="${paint('paper')}" stroke="#E8BE62" stroke-width="3"/>
      <path d="M185 177Q195 107 185 38M191 102L211 78M190 121L173 100M190 76L169 57" fill="none" stroke="#4C9855" stroke-width="5" stroke-linecap="round"/>
      <path d="M186 67Q166 62 164 42Q184 45 186 67ZM190 88Q193 60 217 58Q213 79 190 88ZM192 116Q205 92 225 99Q216 118 192 116ZM186 129Q162 123 157 105Q177 103 186 129ZM187 47Q181 29 190 18Q201 32 187 47Z" fill="${paint('green')}"/>
    `,
    story: `
      <path d="M34 78Q74 63 117 91L121 202Q75 183 35 193L24 177Z" fill="#EA8B75"/>
      <path d="M119 92Q163 64 205 80L217 177L204 194Q162 183 120 202Z" fill="#6E8DEB"/>
      <path d="M31 70Q81 61 119 87V188Q79 165 36 180Z" fill="${paint('paper')}"/>
      <path d="M119 87Q158 60 208 70L204 180Q159 165 119 188Z" fill="${paint('page')}"/>
      <path d="M119 87V188" stroke="#D5B89B" stroke-width="3"/>
      <path d="M44 84Q80 79 107 96M44 96Q79 90 107 107M47 158Q78 151 107 169M133 169Q163 151 194 158" fill="none" stroke="#D9C9AE" stroke-width="3" stroke-linecap="round"/>
      <path d="M47 142L63 121L78 133L94 110L108 145Q79 137 47 142Z" fill="${paint('green')}"/>
      <circle cx="58" cy="109" r="9" fill="#FFD96A"/>
      <path d="M151 122Q146 101 159 95Q170 88 178 99Q182 111 166 124L159 131Z" fill="${paint('coral')}"/>
      <path d="M139 55L144 37L153 53L172 54L159 67L161 85L145 76L129 83L133 66L120 53Z" fill="${paint('gold')}"/>
      <path d="M76 43L80 31L86 42L98 46L86 51L81 63L77 51L65 47Z" fill="#FFDE83"/>
      <path d="M196 39L199 30L203 39L212 42L203 46L199 55L196 46L187 42Z" fill="#BDB0FF"/>
      <path d="M129 181L136 201L145 194L153 199L146 175Z" fill="#F096B9"/>
    `,
    science: `
      <ellipse cx="120" cy="130" rx="105" ry="34" transform="rotate(-27 120 130)" fill="none" stroke="#94C9FF" stroke-width="10" opacity=".65"/>
      <circle cx="120" cy="120" r="71" fill="${paint('planet')}"/>
      <path d="M67 92L82 78L94 81L99 95L112 99L111 115L97 128L86 149L73 146L68 126L56 117ZM135 57L152 68L155 84L172 89L182 108L165 116L145 105L127 86ZM124 136L145 132L161 145L156 164L142 181L131 165Z" fill="${paint('aqua')}" opacity=".86"/>
      <path d="M90 58Q119 43 147 59" fill="none" stroke="#D8F9FF" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <path d="M28 149C-4 198 118 190 196 123Q229 96 213 81" fill="none" stroke="${paint('orbit')}" stroke-width="12" stroke-linecap="round"/>
      <path d="M32 150C7 186 107 179 173 140" fill="none" stroke="#FFF5C2" stroke-width="3" stroke-linecap="round" opacity=".85"/>
      <circle cx="196" cy="48" r="12" fill="${paint('gold')}"/>
      <circle cx="40" cy="72" r="7" fill="#A8E2FF"/>
      <path d="M192 186L196 174L201 186L213 191L201 196L196 208L192 196L180 191Z" fill="#A5CCFF"/>
      <circle cx="64" cy="201" r="4" fill="#E4E9FF"/>
    `,
    songs: `
      <path d="M82 70Q82 61 91 59L167 43Q180 40 180 54V162Q180 182 157 190Q134 197 126 182Q120 167 137 154Q149 146 164 149V89L99 104V184Q99 204 77 210Q53 216 45 201Q38 184 58 172Q68 167 82 170Z" fill="${paint('purple')}"/>
      <path d="M98 69L166 54V73L98 88Z" fill="#DCC4FF" opacity=".85"/>
      <path d="M91 110V172M173 95V148" fill="none" stroke="#F0DFFF" stroke-width="4" stroke-linecap="round" opacity=".65"/>
      <path d="M52 189Q59 178 72 179M136 172Q142 163 153 163" fill="none" stroke="#F0DFFF" stroke-width="5" stroke-linecap="round" opacity=".6"/>
      <path d="M49 74L54 59L60 74L75 80L60 86L54 101L49 86L34 80Z" fill="${paint('gold')}"/>
      <path d="M195 114Q207 129 198 145M207 105Q228 129 211 153" fill="none" stroke="#B9A6F6" stroke-width="6" stroke-linecap="round"/>
      <circle cx="108" cy="32" r="5" fill="#D6C1FF"/>
      <circle cx="198" cy="192" r="6" fill="#F6C4DD"/>
    `,
    growth: `
      <path d="M75 87Q46 95 44 159L48 181M165 87Q194 95 196 159L192 181" stroke="${paint('green')}" stroke-width="15" stroke-linecap="round"/>
      <path d="M97 63V48Q97 30 120 30Q143 30 143 48V63" stroke="${paint('purple')}" stroke-width="12"/>
      <rect x="58" y="53" width="124" height="151" rx="36" fill="${paint('planet')}"/>
      <path d="M58 91Q58 52 96 52H144Q182 52 182 91V113Q120 139 58 113Z" fill="${paint('purple')}"/>
      <path d="M77 78Q80 68 94 67H145" stroke="#EFE1FF" stroke-width="5" stroke-linecap="round" opacity=".6"/>
      <rect x="78" y="142" width="84" height="50" rx="17" fill="${paint('gold')}"/>
      <path d="M90 155H151" stroke="#FFF2B3" stroke-width="4" stroke-linecap="round"/>
      <path d="M146 155V167" stroke="#C99137" stroke-width="5" stroke-linecap="round"/>
      <rect x="109" y="103" width="22" height="28" rx="8" fill="${paint('gold')}"/>
      <path d="M117 114H123" stroke="#FFF4CA" stroke-width="3" stroke-linecap="round"/>
    `,
    history: `
      <path d="M25 135L83 119L157 119L215 135V203H25Z" fill="${paint('bamboo')}"/>
      <path d="M25 121H40V136H55V120H70V136H85V153H25ZM155 136H170V120H185V136H200V121H215V153H155Z" fill="${paint('gold')}"/>
      <path d="M75 75H91V91H108V75H132V91H149V75H165V119H75Z" fill="${paint('gold')}"/>
      <path d="M83 117H157V203H83Z" fill="${paint('gold')}"/>
      <path d="M102 203V168Q102 145 120 145Q138 145 138 168V203Z" fill="#A67337"/>
      <path d="M113 197V168Q113 156 121 154Q109 150 107 167V197Z" fill="#7B573B" opacity=".5"/>
      <path d="M84 119H157M91 134H148M31 166H76M164 166H208M31 185H76M164 185H208M53 154V165M187 154V165M43 168V183M197 168V183" stroke="#BE8D46" stroke-width="3" opacity=".55"/>
      <path d="M74 208H166" stroke="#FFDC8C" stroke-width="7" stroke-linecap="round"/>
      <path d="M120 74V33" stroke="#B88942" stroke-width="5" stroke-linecap="round"/>
      <path d="M123 34Q144 25 160 37L153 48Q139 43 123 52Z" fill="${paint('coral')}"/>
    `,
    classics: `
      <path d="M40 166L171 148L203 171V202L72 220L40 194Z" fill="${paint('purple')}"/>
      <path d="M73 181L195 164V194L73 211Z" fill="${paint('paper')}"/>
      <path d="M42 165L171 147L204 165L73 183Z" fill="#BCA1F0"/>
      <path d="M45 115L169 105L202 127V160L78 176L45 151Z" fill="${paint('green')}"/>
      <path d="M78 140L195 124V153L78 169Z" fill="${paint('paper')}"/>
      <path d="M44 115L168 101L204 122L78 142Z" fill="#94DAB6"/>
      <path d="M39 74L163 51L202 81V114L77 139L39 108Z" fill="${paint('coral')}"/>
      <path d="M78 108L194 85V108L78 131Z" fill="${paint('page')}"/>
      <path d="M40 73L163 48L203 78L77 109Z" fill="${paint('gold')}"/>
      <path d="M69 75L151 59L174 77L93 95Z" stroke="#FFF2BD" stroke-width="3"/>
      <path d="M146 116V145L156 136L166 140V112Z" fill="#E788A4"/>
      <path d="M85 120L135 110M86 157L180 144M84 198L181 185" stroke="#D9C4A3" stroke-width="2" stroke-linecap="round"/>
    `,
    language: `
      <g transform="rotate(-8 116 76)"><rect x="77" y="30" width="79" height="87" rx="18" fill="${paint('bamboo')}"/><rect x="78" y="29" width="76" height="77" rx="17" fill="${paint('gold')}"/><path d="M90 47H140" stroke="#FFF5BB" stroke-width="4" stroke-linecap="round" opacity=".7"/><text x="116" y="85" text-anchor="middle" font-family="Arial, sans-serif" font-size="56" font-weight="700" fill="#FFFDF3">a</text></g>
      <g transform="rotate(-7 73 159)"><rect x="32" y="119" width="83" height="87" rx="18" fill="#43968E"/><rect x="32" y="115" width="81" height="79" rx="18" fill="${paint('aqua')}"/><path d="M45 132H99" stroke="#D6FFE8" stroke-width="4" stroke-linecap="round" opacity=".7"/><text x="73" y="178" text-anchor="middle" font-family="Arial, sans-serif" font-size="56" font-weight="700" fill="#F3FFF9">b</text></g>
      <g transform="rotate(8 165 163)"><rect x="125" y="124" width="83" height="86" rx="18" fill="#7958B4"/><rect x="125" y="120" width="81" height="79" rx="18" fill="${paint('purple')}"/><path d="M139 137H191" stroke="#EEDBFF" stroke-width="4" stroke-linecap="round" opacity=".7"/><text x="166" y="182" text-anchor="middle" font-family="Arial, sans-serif" font-size="56" font-weight="700" fill="#FDF7FF">c</text></g>
    `,
  };
  // Instance-specific paint IDs keep repeated category previews visually independent.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${prefix}-gold" x1=".2" y1="0" x2=".75" y2="1"><stop stop-color="#FFF09D"/><stop offset=".45" stop-color="#FFD25D"/><stop offset="1" stop-color="#DA9628"/></linearGradient>
      <linearGradient id="${prefix}-bamboo" x1="0" y1="0" x2="1" y2=".3"><stop stop-color="#FFE397"/><stop offset=".48" stop-color="#F8CE74"/><stop offset="1" stop-color="#DFA844"/></linearGradient>
      <linearGradient id="${prefix}-paper" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#FFFFF4"/><stop offset="1" stop-color="#F4DCAD"/></linearGradient>
      <linearGradient id="${prefix}-page" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#EDD8BB"/><stop offset=".45" stop-color="#FFFFF6"/><stop offset="1" stop-color="#E5F0FF"/></linearGradient>
      <linearGradient id="${prefix}-green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#B6E99C"/><stop offset="1" stop-color="#439564"/></linearGradient>
      <linearGradient id="${prefix}-coral" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFC3C6"/><stop offset="1" stop-color="#ED7497"/></linearGradient>
      <radialGradient id="${prefix}-planet" cx=".3" cy=".22" r=".86"><stop stop-color="#A2E8FF"/><stop offset=".5" stop-color="#59B6F1"/><stop offset="1" stop-color="#4E66C9"/></radialGradient>
      <linearGradient id="${prefix}-aqua" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#BBF4D9"/><stop offset="1" stop-color="#53C9B4"/></linearGradient>
      <linearGradient id="${prefix}-orbit" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#B6A7F0"/><stop offset=".45" stop-color="#E6D7FD"/><stop offset="1" stop-color="#FFDE93"/></linearGradient>
      <linearGradient id="${prefix}-purple" x1=".2" y1="0" x2=".85" y2="1"><stop stop-color="#DDC2FF"/><stop offset=".4" stop-color="#B18AED"/><stop offset="1" stop-color="#7957CC"/></linearGradient>
    </defs>
    ${Object.hasOwn(artwork, kind) ? artwork[kind] : artwork.story}
  </svg>`;
}
