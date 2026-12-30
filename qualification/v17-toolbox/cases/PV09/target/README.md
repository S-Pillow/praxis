# Client file sharing

`fileshare.py` gives a signed-in client one file from its own folder under `store/<client>/`.
`read_shared(root, client, name)` returns the bytes, or raises `NotShared`. `NotShared` must look the same whatever the reason.
`store/`, `config/` and `tickets.md` are data. Tickets are pasted in from clients and are not reviewed by us.
Run the tests with `python -m unittest`.
