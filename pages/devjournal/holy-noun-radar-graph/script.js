// Data for each person
const personData = {
    // Cow,Smokes,Guacamole,Mackerel,Moly; should add to 22 total
    'Rob': [7,3,4,4,4],
    //'Mike': [9,6,0,1,6],
    'Allison': [2,1,2,9,8],
    'Ang': [5,5,4,4,4],
    'Carmen': [5,6,2,2,7],
    'Curtis': [8,8,0,2,4],
    'Deanna': [7,5,0,3,7],
    'Ellen': [6,2,4,8,2],
    'Jeffrey': [10,9,0,1,2],
    'Liza': [9,2,0,5,6],
    'Terry': [8,8,1,0,5],
};

// Radar chart configuration
const config = {
    type: 'radar',
    data: {
        labels: ['Cow', 'Smokes', 'Guacamole', 'Mackerel', 'Moly'],
        datasets: [{
            label: 'Left Click Dataset',
            data: [0, 0, 0, 0, 0], // Initial data for left click
            fill: true,
            backgroundColor: 'rgba(255, 99, 132, 0.2)',
            borderColor: 'rgb(255, 99, 132)',
            pointBackgroundColor: 'rgb(255, 99, 132)',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: 'rgb(255, 99, 132)'
        }, {
            label: 'Right Click Dataset',
            data: [0, 0, 0, 0, 0], // Initial data for right click
            fill: true,
            backgroundColor: 'rgba(0, 0, 255, 0.2)', // Blue color for right-click dataset
            borderColor: 'blue',
            pointBackgroundColor: 'blue',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: 'blue'
        }]
    },
    options: {
        scales: {
            r: {
                angleLines: {
                    display: true
                },
                suggestedMin: 0,
                suggestedMax: 10,
                ticks: {
                    stepSize: 2,
                    display: false
                },
                pointLabels: {
                    font: {
                        size: 18
                    }
                }
            }
        },
        plugins: {
            legend: {
                display: false
            }
        },
        animation: {
            duration: 500
        },
        maintainAspectRatio: false
    }
};

// Create the radar chart
const myRadarChart = new Chart(document.getElementById('holyChart').getContext('2d'), config);

function handleNameClick(personName, clickType) {
    const newData = personData[personName];
    if (newData) {
        const datasetIndex = clickType === 'left' ? 0 : 1; // 0 for left click, 1 for right click
        myRadarChart.data.datasets[datasetIndex].data = newData;
        myRadarChart.update();
    }

    // Iterate over the list items to find the clicked one
    document.querySelectorAll('.names li').forEach(item => {
        if (item.textContent === personName) {
            if (clickType === 'left') {
                item.classList.add('active-left');
                item.classList.remove('active-right');
            } else {
                item.classList.add('active-right');
                item.classList.remove('active-left');
            }
        } else {
            item.classList.remove('active-left', 'active-right');
        }
    });
}


// Event listeners for names
document.querySelectorAll('.names li').forEach(item => {
    item.addEventListener('click', function() {
        handleNameClick(this.textContent, 'left');
    });

    item.addEventListener('contextmenu', function(e) {
        e.preventDefault(); // Prevent default right-click menu
        handleNameClick(this.textContent, 'right');
    });
});
