# WORKING PARTS: six interface parts with real behaviour

Open `index.html`, no server needed. Original Praxis code with no dependencies.

| Part | Call | Behaviour |
|---|---|---|
| Before and after | `compare(el)` | Pointer, touch and arrow keys, on a range input |
| Hold to confirm | `hold(el, {time, onConfirm})` | Pointer or key; a quick tap offers a two-button choice instead |
| Notices with undo | `notices({time, max})` | Stack; timer waits during hover, focus or a hidden tab |
| Reorder | `reorder(list, {onChange})` | Drag, or Space, arrows, Space; Escape puts it back |
| Command search | `command(dialog, commands)` | Ctrl or Cmd K, word-start matching, focus returns |
| Billing switch | `prices(el)` | Numbers reverse from the value on screen |

Each call returns `destroy()`. Copy the markup from `index.html`, then change the ten `--wp-` tokens in `parts.css`. The list is reordered in the page only: save the order you get in `onChange`. Hold to confirm is not a security control.
