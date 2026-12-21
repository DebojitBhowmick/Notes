from django.contrib.auth.models import User
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from .models import Note
from .serializers import NoteSerializer, UserSerializer


class OwnedNoteMixin:
    """Restrict note queries to the authenticated author."""

    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Note.objects.filter(author=self.request.user)


class NoteListCreate(OwnedNoteMixin, generics.ListCreateAPIView):
    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class NoteDetail(OwnedNoteMixin, generics.RetrieveUpdateDestroyAPIView):
    pass


class NoteDelete(OwnedNoteMixin, generics.DestroyAPIView):
    pass


class CreateUserView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]
