from rest_framework import status, viewsets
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
        serializer.save(owner=self.request.user)
