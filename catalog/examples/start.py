"""Open a Praxis example in your browser. Works from any folder.

    python start.py                 list the examples
    python start.py ascent          open a unique partial match
    python start.py mengto-landscape/accessible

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
        if not page.is_file() or not page.resolve().is_relative_to(HERE.resolve()):
            continue
        name = page.parent.name if page.name == "index.html" else page.relative_to(HERE).with_suffix("").as_posix()
        found[name] = page.relative_to(HERE).as_posix()
    return found


def matches(choices, query):
    query = query.strip().casefold()
    if not query:
        return []
    exact = [name for name in choices if name.casefold() == query]
    return exact or [name for name in choices if query in name.casefold()]


class Handler(http.server.SimpleHTTPRequestHandler):
    # Set here because some Windows PCs label .js files as plain text.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}
    public_suffixes = {".html", ".css", ".js", ".mjs", ".json", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".woff", ".woff2", ".wasm", ".glb", ".gltf", ".bin", ".hdr", ".exr", ".mp3", ".wav", ".ogg", ".mp4", ".webm", ".txt"}

    def send_head(self):
        # Resolve before opening; even a local symlink must not escape the sample root.
        root = pathlib.Path(self.directory).resolve()
        try:
            target = pathlib.Path(self.translate_path(self.path)).resolve(strict=True)
            if (not target.is_relative_to(root) or not target.is_file()
                    or target.suffix.lower() not in self.public_suffixes
                    or any(part.startswith(".") for part in target.relative_to(root).parts)):
                raise OSError("not a public sample asset")
        except (OSError, RuntimeError, ValueError):
            self.send_error(404)
            return None
        return super().send_head()

    def log_message(self, *args):
        pass


def make_server(port=0):
    return http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=str(HERE)))


def main(words):
    choices = pages()
    if not words:
        print("Examples:", *("  " + name for name in choices), sep="\n")
        return 0
    query = " ".join(words)
    found = matches(choices, query)
    if len(found) != 1:
        if found:
            print(f'Ambiguous example "{query}". Choose one:', *("  " + name for name in found), sep="\n")
            return 2
        print(f'Nothing matches "{query}".')
        print("Examples:", *("  " + name for name in choices), sep="\n")
        return 1
    match = found[0]
    server = make_server()
    address = f"http://127.0.0.1:{server.server_port}/{choices[match]}"
    print(f"{match} is at {address}\nPress Ctrl+C here to stop.", flush=True)
    try:
        if not webbrowser.open(address):
            print("Open the address above manually.")
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
