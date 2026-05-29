BLOCKLIST = set()


def add_to_blocklist(jti):
    if jti:
        BLOCKLIST.add(str(jti))


def is_token_revoked(jti):
    return str(jti) in BLOCKLIST if jti is not None else False
