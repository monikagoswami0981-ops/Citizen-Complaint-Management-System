from rest_framework import serializers
from .models import Complaint
from django.contrib.auth import get_user_model

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role']

class ComplaintSerializer(serializers.ModelSerializer):
    created_username = serializers.ReadOnlyField(source='created_by.username')
    assigned_volunteer_username = serializers.ReadOnlyField(source='assigned_volunteer.username')

    class Meta:
        model = Complaint
        fields = [
            'id', 'title', 'description', 'category', 'status', 
            'created_by', 'created_username', 'created_at', 'location', 'image',
            'assigned_volunteer', 'assigned_volunteer_username',
            'volunteer_proof', 'volunteer_remarks', 'rejection_reason',
            'rating', 'feedback', 'area'
        ]
        read_only_fields = ['created_by', 'created_at']
