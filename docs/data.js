// All site content lives here. Edit this file to update the portfolio.

export const profile = {
  name: 'Dippu Kumar',
  shortName: 'Dippu',
  title: 'IT Infrastructure & Cloud Network Engineer',
  tagline: 'Connecting business together.',
  location: 'Bengaluru, Karnataka',
  email: 'dippunetsys@gmail.com',
  phone: '+91 63634 28234',
  summary:
    'IT Infrastructure Engineer with 8+ years of experience supporting enterprise IT environments and day-to-day technical operations. Experienced in maintaining systems, supporting users, troubleshooting hardware, software and network issues, and ensuring reliable infrastructure performance. Strong practical background in system administration, infrastructure support and issue resolution, with a focus on minimising downtime.',
};

// Leave a link empty ('') to hide it.
export const socials = {
  email: 'mailto:dippunetsys@gmail.com',
  phone: 'tel:+916363428234',
  github: 'https://github.com/Dippu-kumar',
  linkedin: '', // TODO: add LinkedIn profile URL
};

// Devices shown in the 3D scene. `tag` links a device to work-experience bullets.
export const devices = {
  cloud: {
    name: 'Cloud',
    about: 'Cloud services on AWS and Azure, plus Office 365, reached through the internet lines.',
    points: [
      'Supported Office 365 and Outlook email for users',
      'Fixed email and connectivity issues to keep communication flowing',
    ],
  },
  isp: {
    name: 'Internet (Airtel & Jio)',
    about: 'Two internet lines from Airtel and Jio, so the office stays online if one goes down.',
    points: [
      'Troubleshot WAN and connectivity issues to keep the office online',
      'Coordinated with vendors to resolve problems quickly',
    ],
  },
  router: {
    name: 'Router',
    about: 'Joins both internet lines (Airtel and Jio) and passes traffic to the firewall.',
    points: [
      'Configured routers to match business network requirements',
      'Troubleshot routers and LAN / WAN issues to keep teams online',
    ],
  },
  firewall: {
    name: 'Firewall',
    about: 'Sits between the router and the LAN, controlling which traffic is allowed in and out.',
    points: [
      'Managed Sophos Firewall with HA configuration for uninterrupted protection',
      'Set up DNAT and application filtering rules',
      'Applied access control to keep business data secure',
    ],
  },
  switch: {
    name: 'Cisco L3 Switches',
    about: 'Stacked layer-3 switches at the heart of the LAN, linking the firewall to every device in the office.',
    points: [
      'Configured VLANs to separate and organise network traffic',
      'Monitored and maintained the network for stable connectivity and performance',
    ],
  },
  core: {
    name: 'Data Center',
    about: 'Dell server rack with a built-in patch panel, where the company\'s core services and data run.',
    points: [
      'Kept enterprise IT running day to day for 8+ years with minimal downtime',
      'Installed and configured the Tally server with daily backups to protect accounting data',
      'Troubleshot server hardware like hard disks and RAM',
      'Supported patch-panel troubleshooting and LAN diagnostics',
    ],
  },
  nas: {
    name: 'NAS Storage',
    about: 'Central network storage where business files are kept and shared.',
    points: [
      'Managed NAS storage, user access and permissions so data stays secure',
      'Handled departmental data management',
    ],
  },
  winserver: {
    name: 'Windows Server',
    about: 'Windows Server 2016 running Active Directory, DNS and DHCP for the company domain.',
    points: [
      'Managed Active Directory users, groups and OUs so staff get the right access',
      'Set up DNS, DHCP and WDS for smooth sign-in and network services',
      'Managed domain-joined systems with primary and additional domain controllers',
      'Configured permissions and security settings on network resources',
    ],
  },
  nvr: {
    name: 'NVR',
    about: 'Network video recorder that stores footage from the CCTV cameras.',
    points: ['Supported CCTV and NVR systems for office security'],
  },
  camera: {
    name: 'CCTV Camera',
    about: 'Camera connected via NVR for the surveillance system.',
    points: ['Supported CCTV cameras as part of the surveillance system'],
  },
  pc: {
    name: 'User Workstations',
    about: 'The desktops and laptops people use every day.',
    points: [
      'Installed and configured Windows, Ubuntu and macOS',
      'Fixed hardware and software issues to keep users productive',
      'Supported Microsoft Office, Outlook and Adobe apps',
      'Supported printers and day-to-day user requests',
    ],
  },
  ap: {
    name: 'Wi-Fi Access Point',
    about: 'Wireless access point that brings Wi-Fi to laptops and phones.',
    points: [
      'Installed, configured and maintained Wi-Fi access points',
      'Configured SSIDs to match network requirements',
      'Troubleshot wireless connectivity for reliable office Wi-Fi',
    ],
  },
  pbx: {
    name: 'Tata IP-PBX',
    about: 'On-site IP-PBX from Tata that routes office calls to the IP phones and out through Tata\'s phone lines.',
    points: [
      'Supported IP phones and VoIP calling on the office network',
      'Coordinated with vendors to keep phone services running',
    ],
  },
  phone: {
    name: 'IP Telephone',
    about: 'Desk phone connected to the Tata IP-PBX, making calls over the office network (VoIP).',
    points: ['Supported IP phones and VoIP on the office network'],
  },
};



// Work history. Each bullet has tags that match the device keys above.
export const experience = [
  {
    company: 'Velnik India Limited',
    role: 'IT Infrastructure / Technical Support',
    start: '2022-09',
    end: null,
    logo: 'logos/velnik-color.avif',
    url: 'https://velnik.com',
    bullets: [
      ['Manage and maintain Active Directory, including user accounts, groups and domain-joined systems.', ['winserver']],
      ['Install, configure and troubleshoot Windows operating systems and business applications.', ['pc']],
      ['Provide technical support for hardware, software, email and connectivity issues.', ['pc', 'cloud']],
      ['Monitor and maintain network infrastructure to ensure stable connectivity and performance.', ['router', 'switch', 'firewall', 'isp']],
      ['Perform VLAN configuration and support switch and patch-panel troubleshooting.', ['switch', 'core']],
      ['Install, configure and maintain Wi-Fi access points and troubleshoot wireless connectivity.', ['ap']],
    ],
  },
  {
    company: 'VSERV Infosystems Pvt Ltd',
    role: 'IT / Network Support',
    start: '2021-10',
    end: '2022-09',
    logo: 'logos/vserv.png',
    url: 'https://vservit.com',
    bullets: [
      ['Supported LAN environments and troubleshot firewalls, routers, switches and wireless access points.', ['firewall', 'router', 'switch', 'ap']],
      ['Configured routers and SSIDs according to network requirements.', ['router', 'ap']],
      ['Managed NAS storage, including user access, permissions and data management.', ['nas']],
      ['Installed and configured Windows, Ubuntu and macOS operating systems.', ['pc']],
      ['Performed Tally server installation, configuration and daily backups.', ['core']],
      ['Troubleshot hardware and system issues involving hard disks, RAM and related components.', ['pc']],
    ],
  },
  {
    company: 'Prime Asset Source Pvt Ltd',
    role: 'IT Support / System Administration',
    start: '2020-11',
    end: '2021-10',
    logo: 'logos/prime.svg',
    url: 'https://primeassetsource.com',
    bullets: [
      ['Managed Active Directory users, groups, organisational units and domain-joined systems.', ['winserver']],
      ['Configured permissions and security settings for network resources.', ['firewall', 'nas', 'winserver']],
      ['Performed LAN diagnostics and supported firewalls, routers and access points.', ['firewall', 'router', 'ap', 'switch']],
      ['Installed and maintained Windows, Ubuntu and macOS operating systems.', ['pc']],
      ['Administered NAS servers, including access controls and data management.', ['nas']],
      ['Supported printers, departmental data management and periodic reporting.', ['pc']],
    ],
  },
  {
    company: 'Aprod Media Tech Pvt Ltd',
    role: 'IT Support / Desktop Support',
    start: '2017-11',
    end: '2020-10',
    logo: null, // no public logo found, initials are shown instead
    url: null,
    bullets: [
      ['Installed, configured and troubleshot Windows operating systems and applications.', ['pc']],
      ['Managed and monitored networking environments and network equipment.', ['switch', 'router']],
      ['Installed, configured and maintained desktop applications and software.', ['pc']],
      ['Supported Adobe applications including Photoshop, Premiere Pro and Illustrator.', ['pc']],
    ],
  },
];

export const skills = [
  ['IT Infrastructure', 'IT Infrastructure Support, System Administration, Infrastructure Maintenance, Technical Support, Hardware Troubleshooting'],
  ['Windows & Server', 'Windows OS, Windows Server 2016, Active Directory, DNS, DHCP, WDS, PDC, ADC, Domain Management'],
  ['Networking', 'LAN, WAN, TCP/IP, VLAN, Routing & Switching, Wi-Fi, Network Troubleshooting, Network Device Management'],
  ['Network Security', 'Sophos Firewall, DNAT, Application Filtering, HA Configuration, Access Control'],
  ['End-User Support', 'Desktop & Laptop Support, Microsoft Office, Outlook, Software Installation & Troubleshooting'],
  ['Surveillance System', 'Access Points, IP Phones, VoIP, CCTV, NVR, NAS, Patch Panel'],
  ['Tools & Platforms', 'Office 365, Sophos, TP-Link, Ubuntu, macOS, Windows'],
  ['Core Competencies', 'Incident Resolution, User Support, System Reliability, Network Monitoring, IT Operations, Vendor Coordination'],
];

export const education = [
  ['Bachelor of Computer Application (BCA)', 'Magadh University, Bodh Gaya (CIMAGE College, Patna)', '2017'],
  ['Intermediate Science (I.Sc)', 'Dr. M.C.P.S. College, Pipra, Siwan', '2014'],
  ['10th', 'Baldeo Prasad Singh High School, Badheya', '2012'],
];
