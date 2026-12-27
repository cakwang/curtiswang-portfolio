document.addEventListener('DOMContentLoaded', () => {
    const logoContainer = document.getElementById('logo-container');
    const hitCountElement = document.getElementById('hit-count');
    let logoWidth, logoHeight;
    let cornerHits = 0;
    
    // Animation vars
    let x = 0;
    let y = 0;
    let xSpeed = 2;
    let ySpeed = 2;
    let angle = 45; // starting angle
    
    // Corner detection tolerance (px)
    const cornerTolerance = 5;
    
    // time (ms) before another corner can register as a legit hit (prevent double-counting if logo hits corner multiple times especially near edge of tolerance range)
    let cornerDebounceActive = false;
    const debounceTime = 500;
    
    // Convert angle to radians, set speeds
    function updateSpeedFromAngle() {
        const radians = angle * (Math.PI / 180);
        xSpeed = 7 * Math.cos(radians);
        ySpeed = 7 * Math.sin(radians);
    }
    
    // Generate random color
    function getRandomColor() {
        const colors = [
            '#FF0000', // R
            '#00FF00', // G
            '#0000FF', // B
            '#00FFFF', // C
            '#FF00FF', // M
            '#FFFF00', // Y
            '#FF8000', // Orange
            '#8000FF'  // Purple
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    // recolor logo
    function changeLogoColor(color) {
        // Select all paths & circles except with class cls-1
        const elements = document.querySelectorAll('#dvd-logo path:not(.cls-1), #dvd-logo circle');
        elements.forEach(element => {
            element.style.fill = color;
        });
    }
    
    // Initialize animation
    function initAnimation() {
        // get actual dimensions of logo
        const svgElement = document.getElementById('dvd-logo');
        const boundingRect = svgElement.getBoundingClientRect();
        logoWidth = boundingRect.width;
        logoHeight = boundingRect.height;
        
        // initialize pos'n
        x = Math.random() * Math.max(0, window.innerWidth - logoWidth);
        y = Math.random() * Math.max(0, window.innerHeight - logoHeight);
        logoContainer.style.left = `${x}px`;
        logoContainer.style.top = `${y}px`;
        
        // initialize color
        changeLogoColor(getRandomColor());
        
        // initialize angle & speed
        updateSpeedFromAngle();
        
        // start animation loop
        requestAnimationFrame(animate);
        
        // handle window resize
        window.addEventListener('resize', () => {
            const resizedRect = svgElement.getBoundingClientRect();
            logoWidth = resizedRect.width;
            logoHeight = resizedRect.height;
            // if logo tries to go outside window after resize, bring it back in
            x = Math.max(0, Math.min(x, window.innerWidth - logoWidth));
            y = Math.max(0, Math.min(y, window.innerHeight - logoHeight));
        });
    }
    
    // Animation loop
    function animate() {
        // Update position
        x += xSpeed;
        y += ySpeed;
        
        // Check for collisions with window edges
        let collision = false;
        let cornerHit = false;
        
        // Variables to track which edges were hit
        let hitRightEdge = false;
        let hitLeftEdge = false;
        let hitBottomEdge = false;
        let hitTopEdge = false;
        
        // Right edge
        if (x + logoWidth >= window.innerWidth) {
            x = window.innerWidth - logoWidth;
            angle = 180 - angle;
            collision = true;
            hitRightEdge = true;
        }
        // Left edge
        else if (x <= 0) {
            x = 0;
            angle = 180 - angle;
            collision = true;
            hitLeftEdge = true;
        }
        
        // Bottom edge
        if (y + logoHeight >= window.innerHeight) {
            y = window.innerHeight - logoHeight;
            angle = 360 - angle;
            collision = true;
            hitBottomEdge = true;
        }
        // Top edge
        else if (y <= 0) {
            y = 0;
            angle = 360 - angle;
            collision = true;
            hitTopEdge = true;
        }
        
        // Check for corner hits
        if (collision) {
            // Top-left corner
            if (hitLeftEdge && hitTopEdge) {
                cornerHit = true;
            }
            // Top-right corner
            else if (hitRightEdge && hitTopEdge) {
                cornerHit = true;
            }
            // Bottom-left corner
            else if (hitLeftEdge && hitBottomEdge) {
                cornerHit = true;
            }
            // Bottom-right corner
            else if (hitRightEdge && hitBottomEdge) {
                cornerHit = true;
            }
            
            // Alternative corner detection using position and tolerance
            if (!cornerHit) {
                // Check if we're close to any corner within the tolerance
                // Top-left corner
                if (x <= cornerTolerance && y <= cornerTolerance) {
                    cornerHit = true;
                }
                // Top-right corner
                else if (x + logoWidth >= window.innerWidth - cornerTolerance && y <= cornerTolerance) {
                    cornerHit = true;
                }
                // Bottom-left corner
                else if (x <= cornerTolerance && y + logoHeight >= window.innerHeight - cornerTolerance) {
                    cornerHit = true;
                }
                // Bottom-right corner
                else if (x + logoWidth >= window.innerWidth - cornerTolerance && 
                         y + logoHeight >= window.innerHeight - cornerTolerance) {
                    cornerHit = true;
                }
            }
            
            // Update corner hit counter if a corner was hit and debounce is not active
            if (cornerHit && !cornerDebounceActive) {
                // Activate debounce to prevent multiple counts
                cornerDebounceActive = true;
                
                // Increment counter
                cornerHits++;
                hitCountElement.textContent = cornerHits;
                
                // Make the counter flash by briefly changing its style
                hitCountElement.style.color = '#ffff00'; // Yellow flash
                setTimeout(() => {
                    hitCountElement.style.color = '#ffffff'; // Back to white
                }, 300);
                
                // Set a timeout to deactivate the debounce after specified time
                setTimeout(() => {
                    cornerDebounceActive = false;
                }, debounceTime);
            }
        }
        
        // Normalize angle to keep it between 0 and 360
        angle = (angle + 360) % 360;
        
        // Make sure angle is a multiple of 45 degrees
        angle = Math.round(angle / 45) * 45;
        
        // Update speeds based on new angle
        updateSpeedFromAngle();
        
        // Change color on collision
        if (collision) {
            changeLogoColor(getRandomColor());
        }
        
        // Update logo position
        logoContainer.style.left = `${x}px`;
        logoContainer.style.top = `${y}px`;
        
        // Continue animation
        requestAnimationFrame(animate);
    }
    
    // Start the animation
    initAnimation();
});
