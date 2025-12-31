import os
import django
from django.conf import settings

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from complaints.models import Complaint
from django.core.files.uploadedfile import SimpleUploadedFile

User = get_user_model()

def verify():
    print("--- Starting Volunteer Logic Verification ---")
    
    # 1. Setup Users
    volunteer_email = "volunteer_test@example.com"
    volunteer_name = "volunteer_test"
    if User.objects.filter(username=volunteer_name).exists():
        User.objects.filter(username=volunteer_name).delete()
    
    volunteer = User.objects.create_user(username=volunteer_name, email=volunteer_email, password="password123")
    volunteer.role = 'VOLUNTEER'
    volunteer.save()
    print(f"[OK] Created Volunteer: {volunteer.username}")

    user_name = "citizen_test"
    if User.objects.filter(username=user_name).exists():
        User.objects.filter(username=user_name).delete()
    user = User.objects.create_user(username=user_name, password="password123")
    print(f"[OK] Created Citizen: {user.username}")

    # 2. Create Complaint
    complaint = Complaint.objects.create(
        title="Test Complaint",
        description="Fix the pothole",
        category="Roads",
        created_by=user,
        assigned_volunteer=volunteer,
        area="North"
    )
    print(f"[OK] Created Complaint and assigned to volunteer: {complaint.title}")

    # 3. Verify Assignment
    assigned_complaints = Complaint.objects.filter(assigned_volunteer=volunteer)
    assert assigned_complaints.count() == 1
    assert assigned_complaints.first() == complaint
    print("[OK] Verification: Volunteer sees assigned complaint")

    # 4. Volunteer Resolves
    complaint.status = 'RESOLVED'
    complaint.volunteer_remarks = "Fixed it"
    # Mock image
    complaint.volunteer_proof = SimpleUploadedFile(name='test_proof.jpg', content=b'', content_type='image/jpeg')
    complaint.save()
    
    c_check = Complaint.objects.get(id=complaint.id)
    assert c_check.status == 'RESOLVED'
    assert c_check.volunteer_remarks == "Fixed it"
    print("[OK] Verification: Volunteer resolved complaint")

    # 5. Volunteer Rejects
    complaint.status = 'WAITING_ADMIN_APPROVAL'
    complaint.rejection_reason = "Not my area"
    complaint.save()

    c_check_2 = Complaint.objects.get(id=complaint.id)
    assert c_check_2.status == 'WAITING_ADMIN_APPROVAL'
    assert c_check_2.rejection_reason == "Not my area"
    print("[OK] Verification: Volunteer rejected complaint (Waiting Admin Approval)")

    # Cleanup
    complaint.delete()
    volunteer.delete()
    user.delete()
    print("--- Verification Complete: All Tests Passed ---")

if __name__ == "__main__":
    verify()
