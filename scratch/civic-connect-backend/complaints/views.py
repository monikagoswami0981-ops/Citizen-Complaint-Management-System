from rest_framework import serializers, viewsets, permissions, parsers, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.conf import settings
from .models import Complaint
from .serializers import ComplaintSerializer

from django.db.models import Q

class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.created_by == request.user or (request.user.is_authenticated and getattr(request.user, 'role', '') == 'ADMIN')

class IsAssignedVolunteer(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        # If already assigned, must be the assigned volunteer
        if obj.assigned_volunteer:
            return obj.assigned_volunteer == request.user
        # If unassigned, allow any volunteer (to claim/resolve it)
        return request.user.role == 'VOLUNTEER'

class IsAdminRole(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'ADMIN'

class ComplaintViewSet(viewsets.ModelViewSet):
    serializer_class = ComplaintSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = (parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser)

    def get_permissions(self):
        if self.action == 'admin_delete':
            return [IsAdminRole()]
        if self.action in ['update', 'partial_update']:
            # Allow owner (User/Admin) OR assigned volunteer
            return [permissions.IsAuthenticated(), (IsOwnerOrReadOnly | IsAssignedVolunteer)()]
        if self.action == 'destroy':
            return [permissions.IsAuthenticated(), IsOwnerOrReadOnly()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'ADMIN':
            return Complaint.objects.all().order_by('-created_at')
        if user.role == 'USER':
            return Complaint.objects.filter(created_by=user).order_by('-created_at')
        if user.role == 'VOLUNTEER':
             # Show assigned OR unassigned (so they can pick up open tasks)
             return Complaint.objects.filter(
                 Q(assigned_volunteer=user) | Q(assigned_volunteer__isnull=True)
             ).order_by('-created_at')
        return Complaint.objects.none()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_update(self, serializer):
        # Auto-assign if unassigned and acting user is volunteer
        if self.request.user.role == 'VOLUNTEER' and not serializer.instance.assigned_volunteer:
            serializer.save(assigned_volunteer=self.request.user)
        else:
            serializer.save()

    @action(detail=True, methods=['post'])
    def admin_delete(self, request, pk=None):
        complaint = self.get_object()
        reason = request.data.get('reason')

        if not reason:
            return Response({'error': 'Reason is required'}, status=status.HTTP_400_BAD_REQUEST)

        complaint.delete()
        return Response({'message': 'Complaint deleted successfully'}, status=status.HTTP_200_OK)

