class ApiError(Exception):
    """Raised anywhere in the service layer; turned into a plain-text HTTP error by the app."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message
