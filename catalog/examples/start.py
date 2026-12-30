"""Opens a Praxis example in your browser. Works from any folder.

    python start.py                 list the examples
    python start.py ascent          open the one called "ascent", or the first whose name contains it

Only this computer can reach it. Press Ctrl+C to stop.
"""
import functools
import http.server
import pathlib
import sys
import webbrowser

HERE = pathlib.Path(__file__).resolve().parent


def pages():
    found = {}
    for page in sorted(HERE.glob("*/*.html")) + sorted(HERE.glob("*.html")):
        name = page.parent.name if page.name == "index.html" else page.relative_to(HERE).with_suffix("").as_posix()
        found[name] = page.relative_to(HERE).as_posix()
    return found


def find(text, choices):
    """An exact name wins. Otherwise the first name containing the text, with a sample's main page before its extra pages."""
    text = text.lower()
    return min((name for name in choices if text in name.lower()), key=lambda name: (name.lower() != text, "/" in name), default=None)


class Handler(http.server.SimpleHTTPRequestHandler):
    # Set here because some Windows PCs label .js files as plain text, which browsers refuse to run.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def log_message(self, *args):
        pass


def make_server(port=0):
    return http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(HERE)))


def main(words):
    choices = pages()
    match = find(words[0], choices) if words else None
    if not match:
        if words:
            print(f'Nothing matches "{words[0]}".')
        print("Examples:", *("  " + name for name in choices), sep="\n")
        return 1 if words else 0
    server = make_server()
    address = f"http://127.0.0.1:{server.server_port}/{choices[match]}"
    print(f"{match} is at {address}\nPress Ctrl+C here to stop.", flush=True)
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
