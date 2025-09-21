# Quickstart: Admin Checkpoint Management

This guide provides steps to validate the Admin Checkpoint Management feature implementation.

## Prerequisites
- Next.js application running on localhost:3000
- MySQL database set up with checkpoints table
- Admin user account created
- JWT authentication configured

## Test Scenarios

### Scenario 1: Create a Checkpoint
1. Log in as an administrator
2. Navigate to the checkpoint management page
3. Click "Add Checkpoint"
4. Fill in:
   - Name: "Main Entrance"
   - Latitude: 14.5995
   - Longitude: 120.9842
   - Active: checked
5. Click "Save"
6. Verify: Checkpoint appears in the list with correct details

### Scenario 2: View Checkpoints
1. Log in as an administrator
2. Navigate to the checkpoint management page
3. Verify: List shows all active checkpoints
4. Check map: Markers appear at correct coordinates

### Scenario 3: Update a Checkpoint
1. From the checkpoint list, click "Edit" on a checkpoint
2. Change the name to "Side Entrance"
3. Click "Save"
4. Verify: Name updated in the list

### Scenario 4: Delete a Checkpoint
1. From the checkpoint list, click "Delete" on a checkpoint
2. Confirm deletion
3. Verify: Checkpoint removed from list

### Scenario 5: Validation Errors
1. Try to create a checkpoint with invalid latitude (e.g., 100)
2. Verify: Error message displayed
3. Try duplicate name
4. Verify: Error message

### Scenario 6: Accessibility Check
1. Use keyboard navigation (Tab) to access all controls
2. Use screen reader to verify labels
3. Test on mobile device for responsiveness

## API Testing
Use tools like Postman or curl to test endpoints:

```bash
# Get all checkpoints
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/checkpoints

# Create checkpoint
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"name":"Test","latitude":0,"longitude":0}' http://localhost:3000/api/checkpoints
```

## Expected Results
- All operations complete successfully for authorized users
- Unauthorized requests return 401
- Invalid data returns 400 with error details
- UI is responsive and accessible
- Map shows checkpoint locations accurately