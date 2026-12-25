<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Member;
use App\Models\Membership;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;

class AuthController extends Controller
{
    /**
     * Register a new user.
     */
    public function register(Request $request)
    {
        // Validate registration information
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'password_confirmation' => 'required|string|same:password',
            'membership_type' => 'required|in:silver,gold,platinum',
            'profile_picture' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $profilePicturePath = null;

        try {
            // Verify membership before creating user
            $membership = Membership::where(
                'type',
                $request->membership_type
            )->first();

            if (!$membership) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid membership type'
                ], 400);
            }

            // Determine initial membership points
            $initialPoints = match ($membership->type) {
                'silver' => 100,
                'gold' => 500,
                'platinum' => 1000,
                default => 0
            };

            // Handle optional profile picture
            if ($request->hasFile('profile_picture')) {
                $profilePicturePath = $request
                    ->file('profile_picture')
                    ->store('profile_pictures', 'public');

                if (!$profilePicturePath) {
                    throw new \RuntimeException(
                        'Profile picture upload failed'
                    );
                }
            }

            // Execute registration as a database transaction
            $result = DB::transaction(function () use (
                $request,
                $membership,
                $initialPoints,
                $profilePicturePath
            ) {
                // Create user
                $user = User::create([
                    'name' => $request->name,
                    'email' => $request->email,
                    'password' => Hash::make($request->password),
                    'profile_picture' => $profilePicturePath,
                    'is_admin' => false,
                    'points' => $initialPoints,
                    'monthly_bookings' => 0,
                    'monthly_bookings_reset_date' => now()->startOfMonth()
                ]);

                // Create active membership
                Member::create([
                    'user_id' => $user->id,
                    'membership_id' => $membership->id,
                    'status' => 'active',
                    'start_date' => now()
                ]);

                // Generate authentication token
                $token = $user
                    ->createToken('auth_token')
                    ->plainTextToken;

                return [
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'profile_picture' => $user->profile_picture
                            ? Storage::disk('public')->url(
                                $user->profile_picture
                            )
                            : null,
                        'membership_type' => $membership->type,
                        'is_admin' => $user->is_admin
                    ],
                    'token' => $token
                ];
            });

            return response()->json([
                'success' => true,
                'message' => 'User registered successfully',
                'data' => $result
            ], 201);

        } catch (\Throwable $e) {
            // Remove uploaded file if registration fails
            if ($profilePicturePath) {
                Storage::disk('public')->delete(
                    $profilePicturePath
                );
            }

            // Report internal error to Laravel
            report($e);

            // Return safe error response
            return response()->json([
                'success' => false,
                'message' => 'Registration failed. Please try again.'
            ], 500);
        }
    }


    /**
     * Login user.
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials'
            ], 401);
        }

        // Get user's current membership
        $membership = $user->membership;
        $membershipType = $membership ? $membership->membership->type : null;

        // Generate token
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'profile_picture' => $user->profile_picture ? Storage::url($user->profile_picture) : null,
                    'membership_type' => $membershipType,
                    'is_admin' => $user->is_admin
                ],
                'token' => $token
            ]
        ]);
    }

    /**
     * Logout user.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully'
        ]);
    }

    /**
     * Get authenticated user.
     */
    public function user(Request $request)
    {
        $user = $request->user();
        $membership = $user->membership;
        $membershipType = $membership ? $membership->membership->type : null;

        return response()->json([
            'success' => true,
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'profile_picture' => $user->profile_picture ? Storage::url($user->profile_picture) : null,
                    'membership_type' => $membershipType
                ]
            ]
        ]);
    }
} 