const EDITOR_CSS = `
:host{display:block;color:var(--primary-text-color);--ink:var(--primary-text-color,#071a40);
--muted:var(--secondary-text-color,#536882);--rule:var(--divider-color,#d9e2ec);--accent:#0085ca;
--badge:#071a40;--symbol:#fff;--active-symbol:#ffd700;
--paper:var(--card-background-color,#fff);font:inherit}
@media(prefers-color-scheme:dark){:host(:not([data-theme])){--badge:#0085ca;--symbol:#fff;--active-symbol:#fff}}
:host([data-theme="dark"]){--badge:#0085ca;--symbol:#fff;--active-symbol:#fff}
*{box-sizing:border-box}nav,.tools,.line,.head,.pair{display:flex;gap:8px;align-items:center}
nav{background:var(--secondary-background-color,#edf3fa);padding:4px;border-radius:12px;gap:3px}
nav{flex-wrap:wrap}nav button{flex:1 1 auto;padding:10px 2px}button,select,input{font:inherit;color:var(--ink);accent-color:var(--accent)}
button,select,summary,input[type=range],input[type=color],input[type=checkbox]{cursor:pointer}
button{overflow-wrap:anywhere;min-width:0;border:0;border-radius:9px;background:transparent;color:var(--primary-color,#0076b6);font-size:14px;font-weight:600;padding:8px}
button:hover{background:var(--secondary-background-color,#edf3fa)}button:disabled{opacity:.45;cursor:default}
nav button{color:var(--ink)}nav button[aria-pressed=true]{background:var(--badge);color:var(--symbol);box-shadow:inset 0 -3px #ffd700}
details{margin:10px 0;border-radius:14px;border:1px solid var(--rule);background:var(--paper)}
details[open]{border-color:var(--accent)}summary{display:flex;align-items:center;gap:12px;list-style:none;padding:14px;font-weight:600}
summary::-webkit-details-marker{display:none}summary:after{content:"";width:7px;height:7px;transform:rotate(45deg);border:solid var(--muted);border-width:0 2px 2px 0;margin-inline-start:auto}
details[open]>summary:after{transform:rotate(225deg)}small,p{display:block;color:var(--muted);font-size:13px;font-weight:400;overflow-wrap:anywhere;line-height:1.45}
small{margin-top:3px}summary span{min-width:0}.glyph{background:var(--badge);color:var(--symbol);display:grid;place-items:center;width:35px;height:35px;flex:none;border-radius:10px;font-size:17px}
details[open]>summary .glyph{color:var(--active-symbol);box-shadow:inset 0 -3px #ffd700}.body{padding:0 14px 8px}.field{padding:11px 0;border-top:1px solid var(--rule)}
.head,.tools{justify-content:space-between}.head{min-height:32px;font-size:14px;font-weight:500}
.line{margin-top:5px}.line>*{min-width:0}input,select{border:1px solid var(--rule);background:var(--paper);padding:8px;border-radius:8px}
input[type=number]{width:78px;text-align:right}input[type=range]{flex:1;width:0;margin:0;padding:0;height:32px}
input[type=color]{width:64px;height:38px;padding:2px}.hex{width:110px;font-family:monospace}
select,ha-form,.wide{width:100%;min-width:0}.head label{flex:1}input[type=checkbox]{width:38px;height:23px;flex:none;appearance:none;border:0;background:#8392a2;border-radius:20px;padding:3px}
input:checked[type=checkbox]{background:#0085ca}input[type=checkbox]:before{content:"";display:block;border-radius:50%;background:white;width:17px;height:17px}
input:checked[type=checkbox]:before{transform:translateX(15px)}.pair span{border-radius:8px;padding:8px;font-weight:600}
.end{text-align:right}.reset{font-size:13px}.reset:hover{text-decoration:underline}
[hidden]{display:none!important}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tools{margin:6px 0}.tools small{max-width:78%}.note{color:var(--warning-color,#ac5710)}
nav{display:flex;flex-wrap:wrap;gap:3px}nav button{flex:1 0 78px}
nav button{font-size:13px;min-width:0;padding:11px 0}
input[type=checkbox]{-webkit-appearance:none;flex-shrink:0}
.glyph{margin-right:6px}
.switchline{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;padding:12px;border-top:1px solid var(--rule);font-size:14px;overflow-wrap:anywhere}
#panels>.switchline{border:none;border-radius:12px;background:var(--secondary-background-color,#eef4fa);font-weight:600}
.presets,.choose{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
.presets button,.choose button{color:var(--ink);border:1px solid var(--rule);position:relative}
.presets button{padding:10px;text-align:start}
.presets b{display:block;margin-top:6px}
.presets span{display:inline-block;margin-inline-end:4px;font-size:17px;line-height:2;padding:0 9px;border-radius:7px}
.presets [aria-pressed=true],.choose [aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.presets [aria-pressed=true]::after{content:"✓";position:absolute;right:6px;top:6px;background:var(--accent);color:white;width:18px;text-align:center;border-radius:50%}
.reading{padding:12px 0;border-top:1px solid var(--rule);overflow-wrap:anywhere;font-size:14px}
.reading>div{display:flex;justify-content:space-between;flex-wrap:wrap;gap:5px}
.reading span{font-size:12px;color:var(--primary-color,#0872a4);font-weight:600}
summary>small{margin-inline-start:12px}

.wx-entry{padding:8px 5px;border-bottom:1px solid var(--rule);overflow-wrap:anywhere}
.wx-entry .line button{flex:1;text-align:start;padding:4px;color:var(--ink)}
.wx-entry .line button[aria-expanded]:after{content:attr(data-action);float:right;color:var(--primary-color);font-size:13px}
.wx-entry .line button[aria-expanded=true]:after{content:attr(data-action)}
.wx-entry input[type=checkbox]{appearance:auto;-webkit-appearance:checkbox;width:19px;height:19px;padding:0;vertical-align:middle}
.wx-entry input[type=checkbox]:before{display:none}
.wx-option{display:block;margin:12px 0}
#readings small{display:block;overflow-wrap:anywhere}
.wx-entry>small:first-of-type{margin-inline-start:34px}
.wx-entry .wide,.wx-entry ha-form,.wx-option select{margin:6px 0}

#readings,.range-options{margin:12px 0;padding:12px;border:1px solid var(--rule);border-radius:15px;background:var(--paper)}
.entity-heading{font-size:18px;font-weight:700;margin-bottom:3px}
.choose.scope button,.choose.view button{min-height:42px;font-weight:600;white-space:normal;padding:8px 3px}
.choose.scope [aria-pressed=true]{background:#073669;color:white;border-color:#168ecc;box-shadow:inset 0 -3px #ffd455}
.choose.view [aria-pressed=true]{color:#052751;background:#cbeaff;border-color:#1386bf;box-shadow:inset 0 -3px #0978b5}
.choose [aria-pressed=true]::before{content:"✓ ";font-weight:bold}
.entity-status{margin:14px 0 3px;font-weight:700;font-size:15px}
.range-options .wx-option{margin-top:0;font-weight:600}

:host input[role=switch][type=checkbox]{
 appearance:none;-webkit-appearance:none;box-sizing:border-box;
 display:inline-block;position:relative;width:44px;min-width:44px;height:26px;
 background:#647488;border:1px solid #536579;border-radius:20px;cursor:pointer;padding:0;
 vertical-align:middle;flex:0 0 44px;box-shadow:none
}
:host input[role=switch][type=checkbox]:checked{background:#0078b5;border-color:#006697}
:host input[role=switch][type=checkbox]::before{
 content:"";position:absolute;display:block;top:3px;left:3px;width:18px;height:18px;
 background:white;border-radius:50%;transform:none;box-shadow:0 1px 2px #0005
}
:host input[role=switch][type=checkbox]:checked::before{transform:translateX(18px)}
:host input[role=switch][type=checkbox]:checked::after{content:"✓";position:absolute;left:5px;top:2px;color:white;font:700 14px/20px sans-serif}
`;
