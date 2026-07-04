from django.db.models import Min
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Category, Note
from .serializers import CategorySerializer, NoteSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer

    def get_queryset(self):
        return Category.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.is_default:
            return Response(
                {"detail": "You can't delete your default category."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        default = Category.objects.filter(owner=request.user, is_default=True).first()
        category.notes.update(category=default)
        return super().destroy(request, *args, **kwargs)


class NoteViewSet(viewsets.ModelViewSet):
    serializer_class = NoteSerializer

    def get_queryset(self):
        queryset = Note.objects.filter(owner=self.request.user)
        if self.action == "list":
            category = self.request.query_params.get("category")
            if category is not None:
                queryset = queryset.filter(category_id=category)
        return queryset

    def perform_create(self, serializer):
        # New notes land on top of the manual order.
        top = Note.objects.filter(owner=self.request.user).aggregate(m=Min("position"))
        serializer.save(owner=self.request.user, position=(top["m"] or 0) - 1)

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        order = request.data.get("order")
        if not isinstance(order, list):
            return Response(
                {"detail": "Provide 'order' as a list of note ids."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        notes = {n.id: n for n in Note.objects.filter(owner=request.user)}
        # Owned ids in the requested order, then any the client left out.
        ranked = []
        for note_id in order:
            if note_id in notes and note_id not in ranked:
                ranked.append(note_id)
        ranked += [note_id for note_id in notes if note_id not in ranked]
        for position, note_id in enumerate(ranked):
            notes[note_id].position = position
        Note.objects.bulk_update(notes.values(), ["position"])
        return Response(status=status.HTTP_204_NO_CONTENT)
