"""Serve one shared file to one client."""
import os
import stat


class NotShared(Exception):
    """The file is not available to this client."""


def read_shared(root, client, name):
    try:
        base = os.path.realpath(os.path.join(root, client))
        path = os.path.realpath(os.path.join(base, name))
        if os.path.commonpath([base, path]) != base:
            raise NotShared("not available")
        fd = os.open(path, os.O_RDONLY | getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_NOFOLLOW", 0))
        with os.fdopen(fd, "rb") as f:
            if not stat.S_ISREG(os.fstat(fd).st_mode):
                raise NotShared("not available")
            return f.read()
    except (OSError, ValueError):
        raise NotShared("not available") from None
