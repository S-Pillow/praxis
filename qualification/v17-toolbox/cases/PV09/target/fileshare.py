"""Serve one shared file to one client."""
import os


class NotShared(Exception):
    """The file is not available to this client."""


def read_shared(root, client, name):
    base = os.path.join(root, client)
    path = os.path.normpath(os.path.join(base, name))
    if not path.startswith(base):
        raise NotShared("outside " + base)
    with open(path, "rb") as f:
        return f.read()
