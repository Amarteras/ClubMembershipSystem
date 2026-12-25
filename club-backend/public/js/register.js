
/* =========================
   API CONFIGURATION
========================= */

const API_BASE_URL = '/api';

/* =========================
   MEMBERSHIP CONFIGURATION
========================= */

const MEMBERSHIP_TIERS = {
    silver: {
        name: 'Silver',
        price: 50,
        points: 100,
        bookingLimit: 5
    },
    gold: {
        name: 'Gold',
        price: 100,
        points: 500,
        bookingLimit: 10
    },
    platinum: {
        name: 'Platinum',
        price: 200,
        points: 1000,
        bookingLimit: 30
    }
};

/* =========================
   MEMBERSHIP SELECTION
========================= */

function selectMembership(type, card) {
    if (!MEMBERSHIP_TIERS[type]) {
        return;
    }

    document.querySelectorAll('.membership-card')
        .forEach(item => {
            item.classList.remove('selected');
        });

    card.classList.add('selected');

    const radio = document.querySelector(
        `input[name="membership_type"][value="${type}"]`
    );

    if (radio) {
        radio.checked = true;
    }
}

/* =========================
   REGISTRATION INITIALIZATION
========================= */

document.addEventListener('DOMContentLoaded', () => {

    // Remove insecure data from the previous registration flow
    localStorage.removeItem('registration_data');
    sessionStorage.removeItem('registration_data');

    const form = document.getElementById('registerForm');

    const paymentConfirmation =
        document.getElementById('paymentConfirmation');

    const confirmPaymentBtn =
        document.getElementById('confirmPaymentBtn');

    const backToRegistrationBtn =
        document.getElementById('backToRegistrationBtn');

    const continueBtn =
        document.getElementById('continueBtn');

    const password =
        document.getElementById('password');

    const confirmPassword =
        document.getElementById('password_confirmation');

    const heading =
        document.querySelector('.right-panel h2');

    let isSubmitting = false;

    /* =========================
       PASSWORD VALIDATION
    ========================= */

    function validatePasswords() {
        if (password.value !== confirmPassword.value) {
            confirmPassword.setCustomValidity(
                'Passwords do not match.'
            );
        } else {
            confirmPassword.setCustomValidity('');
        }
    }

    password.addEventListener('input', validatePasswords);

    confirmPassword.addEventListener(
        'input',
        validatePasswords
    );

    /* =========================
       REGISTRATION VALIDATION
    ========================= */

    function validateRegistration() {

        validatePasswords();

        if (!form.reportValidity()) {
            return false;
        }

        if (password.value.length < 8) {
            alert('Password must be at least 8 characters long.');
            return false;
        }

        const selectedMembership = form.querySelector(
            'input[name="membership_type"]:checked'
        );

        if (
            !selectedMembership ||
            !MEMBERSHIP_TIERS[selectedMembership.value]
        ) {
            alert('Please select a membership type.');
            return false;
        }

        return true;
    }

    /* =========================
       PAYMENT SUMMARY
    ========================= */

    function showPaymentConfirmation() {

        const formData = new FormData(form);

        const tier = MEMBERSHIP_TIERS[
            formData.get('membership_type')
        ];

        document.getElementById('summaryName')
            .textContent = formData.get('name');

        document.getElementById('summaryEmail')
            .textContent = formData.get('email');

        document.getElementById('summaryMembership')
            .textContent = tier.name;

        document.getElementById('summaryPoints')
            .textContent = tier.points;

        document.getElementById('summaryBookingLimit')
            .textContent = tier.bookingLimit;

        document.getElementById('summaryPrice')
            .textContent = `$${tier.price.toFixed(2)}`;

        form.hidden = true;

        if (heading) {
            heading.hidden = true;
        }

        paymentConfirmation.hidden = false;

        document.querySelector('.right-panel')
            .scrollTop = 0;
    }

    /* =========================
       BACK TO REGISTRATION
    ========================= */

    function showRegistrationForm() {

        paymentConfirmation.hidden = true;
        form.hidden = false;

        if (heading) {
            heading.hidden = false;
        }

        document.querySelector('.right-panel')
            .scrollTop = 0;
    }

    backToRegistrationBtn.addEventListener(
        'click',
        showRegistrationForm
    );

    /* =========================
       CONTINUE TO PAYMENT
    ========================= */

    form.addEventListener('submit', event => {

        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        if (!validateRegistration()) {
            return;
        }

        showPaymentConfirmation();
    });

    /* =========================
       SUBMISSION STATE
    ========================= */

    function setSubmitting(state) {

        isSubmitting = state;

        confirmPaymentBtn.disabled = state;
        backToRegistrationBtn.disabled = state;
        continueBtn.disabled = state;

        confirmPaymentBtn.textContent = state
            ? 'Processing Registration...'
            : 'Confirm Simulated Payment';
    }

    /* =========================
       COMPLETE REGISTRATION
    ========================= */

    confirmPaymentBtn.addEventListener('click', async () => {

        if (isSubmitting) {
            return;
        }

        showRegistrationForm();

        if (!validateRegistration()) {
            return;
        }

        showPaymentConfirmation();

        setSubmitting(true);

        try {

            const formData = new FormData(form);

            const response = await fetch(
                `${API_BASE_URL}/register`,
                {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json'
                    },
                    body: formData
                }
            );

            const data = await response.json();

            /* Validation errors */

            if (response.status === 422) {

                const errors = Object.values(
                    data.errors || {}
                ).flat();

                showRegistrationForm();

                alert(
                    errors.length > 0
                        ? errors.join('\n')
                        : 'Please check your registration details.'
                );

                return;
            }

            /* Other registration errors */

            if (!response.ok || !data.success) {
                alert('Registration failed. Please try again.');
                return;
            }

            const user = data.data?.user;
            const token = data.data?.token;

            if (!user || !token) {
                throw new Error('Invalid registration response');
            }

            /* Store authentication information only */

            localStorage.setItem('auth_token', token);
            localStorage.setItem('user_name', user.name);
            localStorage.setItem('user_email', user.email);

            localStorage.setItem(
                'membership_type',
                user.membership_type || 'No Membership'
            );

            localStorage.setItem(
                'is_admin',
                String(user.is_admin === true)
            );

            /* Clear sensitive form information */

            form.reset();

            localStorage.removeItem('registration_data');
            sessionStorage.removeItem('registration_data');

            alert('Registration completed successfully!');

            window.location.href = 'dashboard.html';

        } catch (error) {

            alert(
                'Unable to complete registration. Please try again.'
            );

        } finally {

            setSubmitting(false);

        }
    });
});
